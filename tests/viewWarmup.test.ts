import { afterEach, expect, it, vi } from 'vitest';
import { GameRenderer } from '../src/render/Renderer';
import { VegetationMesh } from '../src/render/VegLod';
import { BoxGeometry, MeshBasicMaterial, Scene } from 'three/webgpu';

afterEach(()=>vi.unstubAllGlobals());

function setup(){
  vi.stubGlobal('window',globalThis);
  const original=vi.fn(), lighting=vi.fn();
  const renderer={
    backend:{parallel:true}, renderObject:original, getRenderObjectFunction:()=>lighting,
    getRenderTarget:()=> 'screen', setRenderTarget:vi.fn(), getMRT:()=>null, setMRT:vi.fn(),
    contextNode:'world', compileAsync:vi.fn(),
  };
  const compileAsync=vi.fn(async()=>{
    renderer.renderObject();
    renderer.contextNode='temporary';
  });
  const view=Object.assign(Object.create(GameRenderer.prototype),{
    backend:'WebGL 2',renderer,passes:[{compileAsync}],preparePipeline:vi.fn(),
    drawLighting:(_scene:unknown,_hands:unknown,draw:()=>void,warm:boolean)=>{
      expect(warm).toBe(true);
      draw();
    },
  }) as GameRenderer;
  return {view,renderer,original,lighting,compileAsync};
}

it('queues the actual lighting pass and restores the ordinary draw function before yielding',async()=>{
  const {view,renderer,original,lighting,compileAsync}=setup();
  const pending=view.prepareView();
  expect(renderer.renderObject).toBe(original);
  await pending;
  expect(compileAsync).toHaveBeenCalledWith(renderer);
  expect(lighting).toHaveBeenCalledOnce();
  expect(renderer.compileAsync).not.toHaveBeenCalled();
  expect(renderer.contextNode).toBe('world');
});

it('restores the target and lighting state if shader preparation fails',async()=>{
  const {view,renderer,original,compileAsync}=setup();
  compileAsync.mockImplementationOnce(async()=>{
    renderer.contextNode='temporary';
    throw Error('device lost');
  });
  await expect(view.prepareView()).rejects.toThrow('device lost');
  expect(renderer.renderObject).toBe(original);
  expect(renderer.setRenderTarget).toHaveBeenCalledWith('screen');
  expect(renderer.setMRT).toHaveBeenCalledWith(null);
  expect(renderer.contextNode).toBe('world');
});

it('leaves unsupported devices on their ordinary warm draw',async()=>{
  const {view,renderer,compileAsync}=setup();
  renderer.backend.parallel=false;
  await view.prepareView();
  expect(compileAsync).not.toHaveBeenCalled();
});

it.each([false,true])('restores every instance and shadow after deployment warm-up (staged %s)',async staged=>{
  const {view}=setup();
  const scene=new Scene();
  const batch=new VegetationMesh(new BoxGeometry(),new MeshBasicMaterial(),123);
  batch.visible=false;
  scene.add(batch);
  const shadow={needsUpdate:false};
  const draw=vi.fn(()=>{
    expect(batch.visible).toBe(true);
    expect(batch.count).toBe(1);
    expect(batch.instanceMatrix.count).toBe(123);
    shadow.needsUpdate=false;
  });
  const prepareView=vi.fn(async()=>{expect(batch.count).toBe(1)});
  Object.assign(view,{scene,draw,prepareView,sun:{shadow}});
  const pending=view.prewarm(staged);
  if(!staged) expect(batch.count).toBe(123);
  await pending;
  expect(prepareView).toHaveBeenCalledTimes(Number(staged));
  expect(draw).toHaveBeenCalledOnce();
  expect(draw.mock.results[0].type).toBe('return');
  expect(batch.count).toBe(123);
  expect(batch.visible).toBe(false);
  expect(batch.frustumCulled).toBe(true);
  expect(shadow.needsUpdate).toBe(true);
});
