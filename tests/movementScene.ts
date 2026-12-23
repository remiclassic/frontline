import { expect, onTestFinished } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, world } from './harness';

export function scene(hz=60,map='valley') {
  const w=world(map), m=match(w,{teamSize:4,vehicles:false,events:false,pace:'tactical'});
  const s=m.player,keys=new Set<string>(),hits=new Set<string>(),settings=new Settings();
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:(k:string)=>keys.has(k),hit:(k:string)=>hits.has(k)};
  const pc=new PlayerController(m,input as unknown as Input,settings,new PerspectiveCamera(78,16/9,.03,800));
  function box(...args:Parameters<typeof m.col.addBox>) {
    const collider=m.col.addBox(...args);
    onTestFinished(()=>{if(m.col.all.includes(collider))m.col.remove(collider);});
    return collider;
  }
  m.spawn(s,'hq');
  if(map==='valley')box(0,0,48,48,0,79.9,80);
  s.pos.set(0,80,0);pc.yaw=0;
  function step(frames=1,...edges:string[]) {
    for (const key of edges) hits.add(key);
    for (let i=0;i<frames;i++) {
      pc.update(1/hz);m.time+=1/hz;hits.clear();
      expect(Number.isFinite(s.pos.x+s.pos.y+s.pos.z+pc.eyeH)).toBe(true);
    }
  }
  function sprint() {
    keys.add('KeyW');keys.add('ShiftLeft');step(hz/2);
    expect(pc.canSlide).toBe(true);
  }
  onTestFinished(()=>cleanup(w,m));
  return {s,m,pc,keys,settings,input,step,sprint,box};
}
