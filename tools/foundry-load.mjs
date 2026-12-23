// Separate Chrome GPU process. Fixed shader work, bounded queue and lifetime.
export async function startLoad(browser,passes,chunk=0){
 const page=await browser.newPage();
 await page.evaluate(({passes,chunk})=>{
  const c=document.createElement('canvas');c.width=1920;c.height=1080;
  const g=c.getContext('webgl2',{powerPreference:'high-performance',antialias:false});
  const program=g.createProgram();
  function shader(kind,src){
   const s=g.createShader(kind);g.shaderSource(s,'#version 300 es\n'+src);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(program,s);
  }
  shader(g.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
  shader(g.FRAGMENT_SHADER,'precision highp float;out vec4 col;uniform float phase;void main(){vec4 p=gl_FragCoord+phase;for(int i=0;i<96;i++)p=sin(p.wxyz+p*1.4);col=p;}');
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('link');
  g.useProgram(program);
  const phase=g.getUniformLocation(program,'phase'),start=performance.now();
  window.stats={draws:0,elapsed:0};
  const pixel=new Uint8Array(4);
  function batch(){
   for(let i=0;i<passes;i++){g.uniform1f(phase,++stats.draws);g.drawArrays(g.TRIANGLES,0,3);if(chunk&&(i+1)%chunk===0)g.flush()}
   g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
   stats.elapsed=performance.now()-start;
   if(stats.elapsed<240000&&!g.isContextLost())setTimeout(batch,1);
  }
  batch();
 },{passes,chunk});
 return page;
}
