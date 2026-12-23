import { afterEach, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Matrix4, MeshBasicMaterial } from 'three/webgpu';
import { AudioManager } from '../src/audio/Audio';
import { acousticMap, LandscapeAudio, type LandscapeFrame } from '../src/audio/LandscapeAudio';
import type { Settings } from '../src/core/Settings';
import { VegLod } from '../src/render/VegLod';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { headwaters } from '../src/world/Watershed';

afterEach(()=>vi.unstubAllGlobals());

function param() {
  return {value:0, setValueAtTime:vi.fn(), linearRampToValueAtTime:vi.fn(),
    exponentialRampToValueAtTime:vi.fn(), cancelScheduledValues:vi.fn(), setTargetAtTime:vi.fn()};
}
function setup(scene=acousticMap(MAPS.valley,new Group())) {
  const node={connect(){}};
  const source=()=>({...node, start:vi.fn(), stop:vi.fn(), frequency:param(), playbackRate:param()});
  const context={
    state:'running', currentTime:0,
    createGain:vi.fn(()=>({...node,gain:param()})),
    createBufferSource:vi.fn(source),
    createOscillator:vi.fn(source),
    createStereoPanner:vi.fn(()=>({...node,pan:param()})),
    createBiquadFilter:vi.fn(()=>({...node,frequency:param(),Q:param()})),
  };
  const ctx=context as unknown as AudioContext;
  const audio=new LandscapeAudio(ctx,node as unknown as AudioNode,{} as AudioBuffer,scene);
  const frame:LandscapeFrame={active:true,migration:0,gust:0,event:null};
  const level=(i=0)=>context.createGain.mock.results[i].value.gain.setTargetAtTime.mock.lastCall[0];
  const pan=(i=0)=>context.createStereoPanner.mock.results[i].value.pan;
  return {context,ctx,audio,frame,level,pan};
}

it('localizes the real spillway, reuses its source on approach and fades beyond earshot',()=>{
  setActiveMap(MAPS.valley);
  const scene=acousticMap(MAPS.valley,new Group().add(headwaters({x:100,z:0,top:35})));
  expect(scene.falls).toHaveLength(1);
  const {audio,context,frame,level,pan}=setup(scene);
  const at=(x:number,yaw=0)=>audio.update(x,8,0,yaw,false,false,false,frame);
  at(0);
  const far=level();
  expect(pan().setTargetAtTime.mock.lastCall[0]).toBeGreaterThan(.5);
  context.currentTime=.3;
  at(75,Math.PI);
  expect(level()).toBeGreaterThan(far*1.4);
  expect(pan().setTargetAtTime.mock.lastCall[0]).toBeLessThan(-.5);
  context.currentTime=.6;
  at(300);
  expect(level()).toBe(0);
  expect(context.createBufferSource).toHaveBeenCalledOnce();
  expect(context.createBufferSource.mock.results[0].value.stop).toHaveBeenCalledOnce();
});

it('matches the floating island parallax on a 2 km map and strengthens wind with altitude',()=>{
  const scene=acousticMap(MAPS['titans-reach'],new Group(),[{x:565,y:245,z:0}]);
  const {audio,context,frame,level,pan}=setup(scene);
  const fly=(x:number,y:number)=>audio.update(x,scene.map.terrain.base+y,0,0,false,false,false,frame);
  fly(0,4);
  expect(context.createGain).not.toHaveBeenCalled();
  context.currentTime=.5;
  fly(970,4);
  expect(context.createOscillator).toHaveBeenCalledOnce();
  expect(pan().setTargetAtTime.mock.lastCall[0]).toBeGreaterThan(0);
  context.currentTime=1;
  fly(970,24);
  const wind=level(1);
  frame.gust=1;
  context.currentTime=1.2;
  fly(970,80);
  expect(level(1)).toBeGreaterThan(wind);
  for (let i=0;i<100;i++) { context.currentTime+=.001; fly(970,80); }
  expect(context.createBufferSource).toHaveBeenCalledOnce();
  expect(pan().setTargetAtTime).toHaveBeenCalledTimes(3);
});

it('creaks only near an actual tree in a gust, once per cooldown',()=>{
  const veg=new VegLod();
  const m=new Matrix4().makeTranslation(-9,3,1).elements;
  const [tree]=veg.add({grass:false,shadow:[true],geos:[new BoxGeometry()]},new Float32Array(m),
    new Float32Array(3),new MeshBasicMaterial(),true);
  tree.userData.veg='pine';
  const {audio,context,frame,pan}=setup(acousticMap(MAPS.valley,new Group(),[],veg));
  const at=(x:number)=>audio.update(x,5,0,0,false,false,false,frame);
  at(0);
  frame.gust=1;
  context.currentTime=1;
  at(87);
  expect(context.createGain).not.toHaveBeenCalled();
  context.currentTime=3;
  at(0);
  expect(pan().value).toBeLessThan(0);
  context.currentTime=4;
  at(0);
  expect(context.createOscillator).toHaveBeenCalledOnce();
});

it('changes wildlife by biome and time, leaving rain and action clear',()=>{
  const phrase=(id:string,night:boolean,rain=false,calm=true)=>{
    const {audio,context,frame}=setup(acousticMap(MAPS[id],new Group()));
    const step=()=>audio.update(0,1,0,0,night,rain,calm,frame);
    step();
    context.currentTime=68;
    step();
    return context.createOscillator.mock.results.map(r=>r.value.frequency.setValueAtTime.mock.calls[0][0]);
  };
  expect(phrase('dreadmarsh',true)).toHaveLength(4);
  expect(phrase('dreadmarsh',false)).toHaveLength(2);
  expect(phrase('frost',true)[0]).toBeLessThan(phrase('frost',false)[0]);
  expect(phrase('dust',true)).toHaveLength(6);
  expect(phrase('coast',true)[0]).toBeLessThan(phrase('coast',false)[0]);
  expect(phrase('hollowlands',false)).not.toEqual(phrase('dreadmarsh',false));
  expect(phrase('hollowlands',true,true)).toEqual([]);
  expect(phrase('frost',false,false,false)).toEqual([]);
});

it('keeps a hard transient voice budget even if sky events are cycled rapidly',()=>{
  const {audio,context,frame}=setup();
  for (const event of ['storm','spirits','starfall','bloom','fracture','storm','spirits','starfall'] as const) {
    frame.event=event;
    context.currentTime+=.04;
    audio.update(0,5,0,0,false,false,true,frame);
  }
  expect(context.createGain).toHaveBeenCalledTimes(12);
  expect(context.createBufferSource).toHaveBeenCalledTimes(3);
  for (const r of context.createOscillator.mock.results) r.value.onended();
  frame.event='spirits';
  context.currentTime+=5;
  audio.update(0,5,0,0,false,false,true,frame);
  expect(context.createGain).toHaveBeenCalledTimes(14);
});

it('starts sky calls once, fades delayed replies on pause, map change or film, and respects mute',()=>{
  vi.stubGlobal('window',{addEventListener(){}});
  vi.stubGlobal('document',{hidden:false});
  const settings={onChange(){},data:{master:1,ambient:1,music:0}};
  const audio=new AudioManager(settings as unknown as Settings);
  const {ctx,context,pan}=setup();
  audio.setLandscape(MAPS.valley,new Group());
  Object.assign(audio,{ctx,buses:{music:{gain:param()},amb:{}}});
  const step=(dt:number,event:'migration'|'bloom'='migration')=>{
    context.currentTime+=.25;
    audio.landscape(dt,event==='migration'?1:0,0,{x:100,y:250,z:0},event);
    audio.update(.01,undefined,false);
  };
  step(.01);
  audio.setListener(0,0,0,Math.PI);
  step(.01);
  expect(context.createOscillator).toHaveBeenCalledTimes(3);
  expect(pan().value).toBeGreaterThan(0);
  expect(pan().setTargetAtTime.mock.lastCall[0]).toBeLessThan(0);
  step(0);
  for (const osc of context.createOscillator.mock.results) {
    expect(osc.value.stop.mock.lastCall[0]).toBeLessThan(1);
  }
  settings.data.ambient=0;
  step(.01,'bloom');
  expect(context.createOscillator).toHaveBeenCalledTimes(3);
  settings.data.ambient=1;
  step(.01,'bloom');
  step(.01,'bloom');
  expect(context.createOscillator).toHaveBeenCalledTimes(5);
  audio.update(.01,undefined,false);
  expect(context.createOscillator.mock.results[4].value.stop).toHaveBeenCalledTimes(2);
  audio.setLandscape(MAPS.valley,new Group());
  step(.01);
  audio.setLandscape(MAPS.frost,new Group());
  expect(context.createOscillator.mock.results[7].value.stop).toHaveBeenCalledTimes(2);
});
