import { afterEach, expect, it, vi } from 'vitest';
import * as T from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import { ActorBatch, ActorLayer } from '../src/render/ActorBatch';
import { ActorRoot } from '../src/render/ActorRoot';
import { CEL_PRESETS } from '../src/render/CelPresets';
import { CelRenderer } from '../src/render/CelRenderer';
import { GameRenderer } from '../src/render/Renderer';
import { sharedMat } from '../src/world/Geo';

afterEach(() => vi.unstubAllGlobals());

it('waits through a cold arrival draw and releases a stalled graphics queue', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  try {
    let ready!: () => void;
    const queue = { onSubmittedWorkDone: () => new Promise<void>(resolve => { ready=resolve; }) };
    const gr = Object.assign(Object.create(GameRenderer.prototype), { renderer:{backend:{device:{queue}}} });
    let landed = false;
    const wait = gr.settleView().then(() => { landed=true; });
    await vi.advanceTimersByTimeAsync(27000);
    expect(landed).toBe(false);
    ready();
    await wait;
    expect(vi.getTimerCount()).toBe(0);
    const stalled = gr.settleView();
    await vi.advanceTimersByTimeAsync(45000);
    await stalled;
    expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
});

it('uses final lighting for the whole arrival view while keeping the live frame budget', () => {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera();
  const geo=new T.BoxGeometry(), source=new T.MeshStandardNodeMaterial();
  const meshes=Array.from({length:32},()=>new T.Mesh(geo,source));
  const drawn:T.Material[]=[];
  type Draw=(o:T.Mesh,s:T.Scene,c:T.Camera,g:T.BufferGeometry,m:T.Material)=>void;
  let hook:Draw | null=null;
  const renderer={
    getRenderObjectFunction:()=>hook,
    setRenderObjectFunction:(fn:Draw|null)=>{hook=fn;},
    renderObject:(_o:T.Mesh,_s:T.Scene,_c:T.Camera,_g:T.BufferGeometry,m:T.Material)=>drawn.push(m),
  } as unknown as T.WebGPURenderer;
  const cel=new CelRenderer({renderer});
  cel.configure(CEL_PRESETS['cel-hybrid']);
  const draw=()=>{for(const m of meshes)hook!(m,scene,camera,geo,source)};
  cel.draw(scene,undefined,draw);
  expect(drawn).toContain(source);
  drawn.length=0;
  cel.draw(scene,undefined,draw,true);
  expect(drawn).toHaveLength(meshes.length);
  expect(drawn).not.toContain(source);
  const warmed=drawn.splice(0);
  cel.draw(scene,undefined,draw);
  expect(drawn).toEqual(warmed);
  // A fresh actor entering the frame shares this already prepared variant.
  // Its thirteenth part must not fall back to a second lighting program.
  drawn.length=0;
  cel.draw(scene,undefined,()=>{
    for(const mesh of meshes)hook!(mesh.clone(),scene,camera,geo,source);
  });
  expect(drawn).toEqual(warmed);
  expect(hook).toBeNull();
  source.dispose();
  geo.dispose();
});

it('shares one pose between the actor batch, attached meshes and subsequent render passes', () => {
  const scene = new T.Scene(), layer = new ActorLayer(), actor = new ActorRoot();
  // Match SoldierView. Untagged shared-material meshes use the prop pool.
  actor.userData.inkActor = true;
  scene.matrixAutoUpdate = false;
  scene.add(layer);
  layer.add(actor);
  const geo = new T.BoxGeometry().toNonIndexed();
  const body = new T.Mesh(geo, sharedMat), model = new T.Group(), cloth = new T.Group();
  actor.add(model);
  model.add(body);
  body.add(cloth);
  actor.position.x = 2;
  body.position.x = 3;
  cloth.position.x = 4;
  // Ordinary updates remain enabled through warm-up.
  scene.updateMatrixWorld();
  expect(cloth.matrixWorld.elements[12]).toBe(9);
  const batch = new ActorBatch(scene, layer);
  batch.adopt(layer);
  const update = vi.spyOn(cloth, 'updateMatrixWorld');
  const pose = new T.Matrix4();
  const mesh = batch.pools[0].mesh;
  actor.position.x = 7;
  batch.sync();
  scene.updateMatrixWorld();
  scene.updateMatrixWorld();
  expect(update).toHaveBeenCalledTimes(1);
  expect(mesh.getMatrixAt(0, pose).elements[12]).toBe(10);
  expect(cloth.matrixWorld.elements[12]).toBe(14);

  model.visible = false;
  actor.position.x = 13;
  batch.sync();
  expect(update).toHaveBeenCalledTimes(1);
  expect(mesh.getVisibleAt(0)).toBe(false);
  model.visible = true;
  batch.sync();
  expect(mesh.getVisibleAt(0)).toBe(true);
  expect(mesh.getMatrixAt(0, pose).elements[12]).toBe(16);
  expect(cloth.matrixWorld.elements[12]).toBe(20);
  layer.position.x = 5;
  scene.updateMatrixWorld(true);
  expect(cloth.matrixWorld.elements[12]).toBe(25);
  batch.dispose();
  layer.position.x = 6;
  scene.updateMatrixWorld();
  expect(cloth.matrixWorld.elements[12]).toBe(26);
  geo.dispose();
});

it('keeps rigid face ornaments in their own material and leaves animated heads unbatched',()=>{
  const scene=new T.Scene(),layer=new ActorLayer();
  scene.add(layer);
  const geo=new T.BoxGeometry().toNonIndexed(),mat=sharedMat.clone();
  mat.userData.campPaint='face';
  const ear=new T.Mesh(geo,mat),head=new T.Mesh(geo,mat);
  head.morphTargetInfluences=[0];
  ear.castShadow=head.castShadow=true;
  layer.add(ear,head);
  const batch=new ActorBatch(scene,layer,1,'camp');
  batch.adopt(layer);batch.sync();
  expect(batch.count).toBe(1);
  expect(batch.pools[2].mesh.material).toBe(mat);
  expect(ear.layers.isEnabled(0)).toBe(false);
  expect(head.layers.isEnabled(0)).toBe(true);
  batch.dispose();geo.dispose();mat.dispose();
});

it('batches rigid camp parts without changing shadows, detail levels or independent materials', () => {
  const scene = new T.Scene(), layer = new ActorLayer(), actor = new ActorRoot();
  scene.add(layer);
  layer.add(actor);
  const geo = new T.BoxGeometry().toNonIndexed(), faceMat = new T.MeshBasicMaterial();
  const body = new T.Mesh(geo, sharedMat), distant = new T.Mesh(geo, sharedMat);
  const face = new T.Mesh(geo, faceMat), skin = new T.SkinnedMesh(geo, sharedMat);
  const cloth = new T.Mesh(geo, sharedMat), receiver = new T.Mesh(geo, sharedMat);
  body.castShadow = true;
  distant.visible = false;
  cloth.userData.dynamicCloth = true;
  receiver.receiveShadow = true;
  actor.add(body, distant, face, skin, cloth, receiver);
  const batch = new ActorBatch(scene, layer, 1, 'camp');
  batch.adopt(layer);
  batch.sync();
  const [near, far] = batch.pools.map(p => p.mesh);
  expect(batch.count).toBe(2);
  expect(near.castShadow).toBe(true);
  expect(far.castShadow).toBe(false);
  expect(near.getVisibleAt(0)).toBe(true);
  expect(far.getVisibleAt(0)).toBe(false);
  for (const part of [face, skin, cloth, receiver]) expect(part.layers.isEnabled(0)).toBe(true);
  body.visible = false;
  distant.visible = true;
  actor.position.x = 25;
  batch.sync();
  expect(near.getVisibleAt(0)).toBe(false);
  expect(far.getVisibleAt(0)).toBe(true);
  expect(far.getMatrixAt(0, new T.Matrix4()).elements[12]).toBe(25);
  actor.removeFromParent();
  batch.sync();
  expect(batch.shown).toBe(0);
  batch.dispose();
  expect(body.layers.isEnabled(0)).toBe(true);
  expect(distant.layers.isEnabled(0)).toBe(true);
  expect(scene.children).toEqual([layer]);
  faceMat.dispose();
  geo.dispose();
});

it('resizes the drawing buffer once per change of scale or viewport', () => {
  const viewport = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1 };
  vi.stubGlobal('window', viewport);
  vi.stubGlobal('innerWidth', viewport.innerWidth);
  vi.stubGlobal('innerHeight', viewport.innerHeight);
  vi.stubGlobal('document', { getElementById: () => null });
  vi.stubGlobal('location', { search: '' });
  const settings = new Settings();
  const gr = new GameRenderer({style:{}} as HTMLCanvasElement, settings);
  const size = new T.Vector2();
  let ratio = 1;
  const setDrawingBufferSize = vi.fn((w: number, h: number, r: number) => {
    size.set(w, h);
    ratio = r;
  });
  gr.renderer = {
    getSize: (out: T.Vector2) => out.copy(size),
    getPixelRatio: () => ratio, setDrawingBufferSize,
  } as unknown as T.WebGPURenderer;
  gr.resize();
  gr.resize();
  expect(setDrawingBufferSize).toHaveBeenCalledTimes(1);
  gr.dynScale = .75;
  gr.resize();
  expect(setDrawingBufferSize).toHaveBeenLastCalledWith(1280, 720, .75);
  viewport.innerWidth = 960;
  vi.stubGlobal('innerWidth', viewport.innerWidth);
  gr.resize();
  expect(gr.camera.aspect).toBeCloseTo(4 / 3);
  expect(setDrawingBufferSize).toHaveBeenCalledTimes(3);
});

it('keeps the warmed WebGPU crowd pipeline alive until the batch is released',()=>{
  const scene=new T.Scene(), layer=new ActorLayer();
  scene.add(layer);
  const geo=new T.BoxGeometry().toNonIndexed();
  const part=new T.Mesh(geo,sharedMat);
  part.castShadow=true;
  layer.add(part);
  const batch=new ActorBatch(scene,layer,1,'camp');
  batch.adopt(layer);
  batch.instanceCrowds=true;
  const finish=batch.prepareCrowd()!;
  const sample=scene.children.find(o=>o instanceof T.InstancedMesh) as T.InstancedMesh;
  const dispose=vi.spyOn(sample,'dispose');
  expect(sample.castShadow).toBe(true);
  finish();
  expect(sample.parent).toBeNull();
  expect(dispose).not.toHaveBeenCalled();
  batch.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  geo.dispose();
});
