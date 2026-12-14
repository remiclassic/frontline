import {expect,it,vi} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three/webgpu';
import {world,match,cleanup} from './harness';
import {Settings} from '../src/core/Settings';
import type {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';

it.each([true,false])('a settled tap hits the dot, then a burst spreads (third person %s)', thirdPerson => {
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const input={
    active:true,buttons:[false,false,true],btnPressed:[false,false,false],
    mouseDX:0,mouseDY:0,moveX:0,moveY:0,keys:new Set(),hit:()=>false,down:()=>false,
  };
  const settings=new Settings(), cam=new PerspectiveCamera(78,16/9);
  Object.assign(settings.data,{thirdPerson,reducedMotion:true});
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,10,10,0,99.9,100);
  const wall=m.col.addBox(0,-180,10,.1,0,90,115);
  const shots:Vector3[]=[];
  m.ev.on('shot',e=>{if(e.s===p)shots.push(new Vector3(e.ex,e.ey,e.ez));});
  const tick=()=>{pc.update(1/60);cam.updateMatrixWorld();};
  const rng=vi.spyOn(Math,'random').mockReturnValue(.96);
  try {
    m.spawn(p,'hq');
    p.pos.set(0,100,0);
    pc.yaw=pc.pitch=pc.switchT=0;
    for(let i=0;i<50;i++)tick();
    expect(p.fireMode).toBe('auto');
    expect(p.showBody).toBe(thirdPerson);
    // The press and release both happened between frames.
    input.btnPressed[0]=true;
    tick();
    expect(shots).toHaveLength(1);
    expect(shots[0].distanceTo(pc.projectFocus(new Vector3()).unproject(cam))).toBeLessThan(1e-6);
    input.btnPressed[0]=false;
    input.buttons[0]=true;
    p.cooldown=0;
    tick();
    expect(shots[1].distanceTo(pc.projectFocus(new Vector3()).unproject(cam))).toBeGreaterThan(.2);
  } finally {
    rng.mockRestore();
    m.col.remove(wall);m.col.remove(floor);cleanup(w,m);
  }
});

it('the shoulder dot follows friendly-fire rules and previews the full shot distance',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false,friendlyFire:true}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9);
  settings.data.reducedMotion=settings.data.thirdPerson=true;
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,hit:()=>false,down:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,195,10,10,0,99.9,100);
  const wall=m.col.addBox(0,-195,10,.1,0,90,115);
  try {
    const friend=m.teams[p.team].find(s=>s!==p)!;
    m.spawn(p,'hq');m.spawn(friend,'hq');
    p.pos.set(0,100,195);friend.pos.set(0,100,185);
    pc.yaw=pc.pitch=0;
    pc.update(1/60);cam.updateMatrixWorld();
    const point=()=>pc.projectFocus(new Vector3()).unproject(cam);
    expect(point().z).toBeCloseTo(185.196,2);
    m.battle.friendlyFire=false;
    expect(point().z).toBeCloseTo(-194.9,4);
  } finally {m.col.remove(wall);m.col.remove(floor);cleanup(w,m);}
});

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
