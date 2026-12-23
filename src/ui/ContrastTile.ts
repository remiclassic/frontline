// The project's DOM types expose the WebGPU objects but omit the flag namespaces.
declare const GPUBufferUsage: Record<'STORAGE'|'COPY_SRC'|'COPY_DST'|'MAP_READ',number>;
declare const GPUTextureUsage: Record<'COPY_DST'|'TEXTURE_BINDING'|'COPY_SRC',number>;
declare const GPUMapMode: {READ:number};

export function readableContext(canvas:HTMLCanvasElement) {
  if(typeof GPUTextureUsage==='undefined')return;
  const context=canvas.getContext?.('webgpu') as GPUCanvasContext|null;
  const config=context?.getConfiguration?.();
  if(context && config && ((config.usage??0)&GPUTextureUsage.COPY_SRC))
    return {context,device:config.device};
}

// The WebGPU presentation texture is copyable but not directly sampleable.
// Resize on the GPU and map only the small RGBA tile for HUD contrast.
export class ContrastTile {
  private source?: GPUTexture;
  private group?: GPUBindGroup;
  private readonly pipeline: GPUComputePipeline;
  private readonly result: GPUBuffer;
  private readonly readback: GPUBuffer;
  private readonly sampler: GPUSampler;

  constructor(readonly device: GPUDevice, private width: number, private height: number) {
    const size=width*height*4;
    this.result=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
    this.readback=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
    this.sampler=device.createSampler({minFilter:'linear',magFilter:'linear'});
    const module=device.createShaderModule({code:`
      @group(0) @binding(0) var frame: texture_2d<f32>;
      @group(0) @binding(1) var linearSampler: sampler;
      @group(0) @binding(2) var<storage,read_write> pixels: array<u32>;
      @compute @workgroup_size(8,8)
      fn main(@builtin(global_invocation_id) p: vec3u) {
        if (p.x >= ${width}u || p.y >= ${height}u) { return; }
        let uv=(vec2f(p.xy)+0.5)/vec2f(${width},${height});
        pixels[p.y*${width}u+p.x]=pack4x8unorm(textureSampleLevel(frame,linearSampler,uv,0.0));
      }`});
    this.pipeline=device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'main'}});
  }

  async pixels(frame: GPUTexture) {
    const {device,readback,result,width,height}=this;
    if(this.source?.width!==frame.width || this.source.height!==frame.height || this.source.format!==frame.format){
      this.source?.destroy();
      this.source=device.createTexture({size:[frame.width,frame.height],format:frame.format,
        usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING});
      this.group=device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[
        {binding:0,resource:this.source.createView()},{binding:1,resource:this.sampler},
        {binding:2,resource:{buffer:result}},
      ]});
    }
    const encoder=device.createCommandEncoder();
    encoder.copyTextureToTexture({texture:frame},{texture:this.source},[frame.width,frame.height]);
    const pass=encoder.beginComputePass();
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0,this.group!);
    pass.dispatchWorkgroups(Math.ceil(width/8),Math.ceil(height/8));
    pass.end();
    encoder.copyBufferToBuffer(result,0,readback,0,width*height*4);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    try{return new Uint8ClampedArray(readback.getMappedRange()).slice();}
    finally{readback.unmap();}
  }

  dispose(){
    this.source?.destroy();
    this.result.destroy();
    this.readback.destroy();
  }
}
