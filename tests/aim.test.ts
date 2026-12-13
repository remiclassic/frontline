import {expect,it,vi} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three/webgpu';
import {world,match,cleanup} from './harness';
import {Settings} from '../src/core/Settings';
import type {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';

it('projects shots into the current frame even when turning, leaning and firing together',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const input={
    active:true,buttons:[true,false,false],btnPressed:[true,false,false],
    mouseDX:150,mouseDY:-210,moveX:0,moveY:0,keys:new Set(),
    hit:()=>false,down:(key:string)=>key==='KeyX'||key==='KeyD'
  };
  // The centred projection here is the eye camera. Shoulder projection has
  // its own parallax test in movementCamera.test.ts.
  const settings=new Settings();
  settings.data.thirdPerson=false;
  const cam=new PerspectiveCamera(75,16/9),pc=new PlayerController(m,input as unknown as Input,settings,cam);
  m.spawn(p,'hq');
  pc.switchT=0;
  const hits:Vector3[]=[],origins:Vector3[]=[];
  m.ev.on('shot',e=>{
    if(e.s!==p)return;
    origins.push(new Vector3(e.ox,e.oy,e.oz));
    hits.push(new Vector3(e.ex,e.ey,e.ez));
  });
  const rng=vi.spyOn(Math,'random');
  try{
    // First sample is dead centre. Second is straight up in camera space at half spread.
    for(const sample of [0,.25]){
      rng.mockReturnValue(sample);
      p.cooldown=0;
      input.buttons[2]=sample>0;
      pc.ads=sample>0?1:0;
      const ammo=p.slot.ammo;
      pc.update(.032);
      cam.updateMatrixWorld();
      expect(p.slot.ammo).toBe(ammo-1);
      expect(origins.pop()!.distanceTo(cam.position)).toBeLessThan(1e-7);
      const hit=hits.pop()!.project(cam);
      expect(hit.x).toBeCloseTo(0,7);
      expect(hit.y).toBeCloseTo(Math.sqrt(sample)*pc.spread*cam.projectionMatrix.elements[5],7);
    }
  }finally{
    rng.mockRestore();
    cleanup(w,m);
  }
});
