import {afterEach,expect,test,vi} from 'vitest';
import * as T from 'three/webgpu';
import type {Game} from '../src/Game';
import {GateWatch} from '../src/living/GateWatch';
import {height} from '../server/live/regionSurvey.mjs';
import {runner,steer,stepRunner,pose} from '../server/live/verticalQA.mjs';
import {Walker} from '../src/warcamp/Walker';
import {Settings} from '../src/core/Settings';
import {DEFAULT_LOOK} from '../src/core/Career';
import {ColliderWorld} from '../src/world/Colliders';
import {WATER_Y} from '../src/world/Layout';

afterEach(()=>vi.unstubAllGlobals());
function fixture(search='?traverse',heightAt=(_x:number,_z:number)=>15.26){
 vi.stubGlobal('location',{search,origin:'http://127.0.0.1:35183',hostname:'127.0.0.1'});
 const camp={livingOnline:false};
 const game={choice:{cls:'medic'},career:{data:{look:DEFAULT_LOOK}},camp,
  gr:{scene:new T.Scene(),camera:new T.PerspectiveCamera(75,16/9),removeViewmodel(){}},
  terrain:{heightAt,raycast:()=>Infinity},col:new ColliderWorld(),settings:new Settings(),
  audio:{step(){},land(){}}} as unknown as Game;
 const w=new Walker(game);w.skip();
 const step=(forward=0,jump=false,side=0,dodge=false,sprint=false,dt=1/60)=>w.tick(dt,side,forward,0,0,sprint,jump,dodge);
 return {w,game,t:w.traversal!,col:game.col,camp,step};
}

test('traversal is opt-in, off in gate rooms and locked during an online transition',()=>{
 for(const flag of ['?camp','?living&region','?traverse&gateQA','?traverse&gateQA&verticalQA&browserHostQA=x']){
  const {w}=fixture(flag);expect(w.traversal).toBeUndefined();w.dispose();
 }
 const {w,t,step,col,camp}=fixture();
 w.teleport(-4,91.64,Math.PI);
 t.registerClimb(col.addBox(-4,94,2.2,2,0,13,22.15));
 step(1,true);expect(t.attached).toBe(true);
 camp.livingOnline=true;step(1);
 expect(t.attached).toBe(false);expect(t.ready).toBe(false);w.dispose();
});

test('Crownpine course supports a continuous mantle, climb, hang, pull, glide and landing',()=>{
 const {w,t,col,step}=fixture();
 t.registerClimb(col.addBox(-4,94,2.2,2,0,13.05,22.15));
 t.registerClimb(col.addBox(-4,90.9,1.65,1.1,0,13.59,16.39));
 w.teleport(-4,89.46,Math.PI);
 step(1,true);expect(t.mode).toBe('mantle');
 for(let i=0;i<85;i++)step(1);
 expect(w.y).toBeCloseTo(16.39);expect(w.z).toBeCloseTo(91.66);
 step(1,true);
 for(let i=0;i<180&&t.mode==='climb';i++)step(1);
 expect(t.mode).toBe('hang');expect(t.handY).toBeCloseTo(22.15);
 const x=w.x;
 for(let i=0;i<15;i++)step(0,false,1);
 expect(w.x).toBeLessThan(x);
 step(0,true);expect(t.mode).toBe('mantle');
 for(let i=0;i<60;i++)step();
 expect(w.y).toBeCloseTo(22.15);expect(w.isGrounded).toBe(true);
 w.yaw=0;
 step(1,true);
 for(let i=0;i<24;i++)step(1);
 step(1,true);
 expect(t.mode).toBe('glide');
 for(let i=0;i<300&&t.mode==='glide';i++)step(1);
 expect(w.z).toBeLessThan(85);expect(w.isGrounded).toBe(true);
 const spent=t.stamina;
 for(let i=0;i<100;i++)step();
 expect(t.stamina).toBeGreaterThan(spent);
 w.dispose();
});

test('secure surfaces, overhead blockers and deleted contacts prevent unsafe traversal',()=>{
 const {w,t,step,col}=fixture();
 w.teleport(-4,91.64,Math.PI);
 const c=col.addBox(-4,94,2.2,2,0,13,17);
 step(0,true);expect(t.attached).toBe(false);
 w.teleport(-4,91.64,Math.PI);t.registerClimb(c);
 col.addBox(-4,94,2.2,2,0,18.2,19);
 step(1,true);
 for(let i=0;i<36;i++)step(1);
 expect(t.mode).toBe('hang');expect(w.z).toBeLessThan(92);
 col.remove(c);step();
 expect(t.attached).toBe(false);w.dispose();
});

test('natural tree contacts allow a controlled drop but no balancing on thin trunks',()=>{
 const {w,t,step,col}=fixture();
 const tree=col.addCyl(-4,93,.29,14,20);tree.trunk=true;
 w.teleport(-4,92.35,Math.PI);
 step(1,true);
 for(let i=0;i<132;i++)step(1);
 expect(t.mode).toBe('climb');expect(w.y).toBeLessThan(20);
 step(0,false,0,true);expect(t.mode).toBe('fall');
 for(let i=0;i<60;i++)step();
 expect(w.isGrounded).toBe(true);w.dispose();
});

test('deep water uses the same swimmer and stroke clock, sprint depletes and rest recovers',()=>{
 const {w,t,step}=fixture('?traverse',()=>WATER_Y-3);
 w.teleport(116,65,0);
 step();expect(t.mode).toBe('swim');
 for(let i=0;i<90;i++)step(1,false,0,false,true);
 expect(w.actor.soldier.swimming).toBe(true);
 expect(w.y).toBeCloseTo(WATER_Y-1.14);
 const spent=t.stamina;expect(spent).toBeLessThan(1);
 for(let i=0;i<120;i++)step();
 expect(t.stamina).toBeGreaterThan(spent);w.dispose();
});

test('designated thin rails vault onto clear ground and cannot clip a blocker',()=>{
 const {w,t,step,col}=fixture();
 w.teleport(-4,91.48,Math.PI);
 t.registerClimb(col.addBox(-4,92,2,.16,0,14,16.14));
 step(1,true);expect(t.mode).toBe('mantle');
 for(let i=0;i<74;i++)step();
 expect(w.z).toBeGreaterThan(92.48);expect(w.isGrounded).toBe(true);
 w.teleport(-4,91.48,Math.PI);
 col.addBox(-4,92.64,2,.21,0,14,18);
 step(1,true);expect(t.mode).not.toBe('mantle');
 w.dispose();
});

test.each([60,30,20])('dedicated Windward course follows Walker motion at %i fps and exposes only validated remote poses',fps=>{
 const ground=(x:number,z:number)=>{
   const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
   const row=(k:number)=>(1-u)*height(i,k)+u*height(i+1,k);
   return (1-v)*row(j)+v*row(j+1);
 };
 const {w,t,game,col,step}=fixture('?camp&living&region&traverse&gateQA&verticalQA',ground);
 t.registerClimb(col.addBox(-4,94,2.2,2,0,13.05,22.15));
 t.registerClimb(col.addBox(-4,90.9,1.65,1.1,0,13.59,16.39));
 w.yaw=Math.PI;
 const p=runner();
 let socket:any;
 vi.stubGlobal('sessionStorage',{getItem(){return null;},setItem(){}});
 vi.stubGlobal('WebSocket',class{
   readyState=1;bufferedAmount=0;
   constructor(){socket=this;}
   send(data:string){
     const m=JSON.parse(data);
     if(m.t==='join')expect(m.vertical).toBe(true);
     else expect(steer(p,m)).toBe(true);
   }
   close(){}
 });
 const gate=new GateWatch(game,w);
 const message=(m:object)=>socket.onmessage({data:JSON.stringify(m)});
 socket.onopen();message({ticket:'lab',id:'self',seq:0});
 const sync=()=>message({rows:[['self',p.x,p.z,pose(p)],['peer',p.x+1,p.z,pose(p)]]});
 sync();
 const states=new Set<string>();
 let frame=0;
 const drive=(ticks:number,forward=1,jump=false,side=0)=>{
   for(let i=0;i<ticks;i+=60/fps){
     step(forward,jump&&i===0,side,false,false,1/fps);gate.tick(1/fps,true);
     for(let j=0;j<60/fps;j++){
       if(++frame%2===0)stepRunner(p);
       if(frame%6===0){sync();states.add(gate.authority!.mode);}
     }
   }
 };
 drive(757);drive(52,0,false,1);drive(95);
 expect(w.z).toBeCloseTo(89.46);expect(p.z).toBeCloseTo(89.46);
 drive(85,1,true);drive(124,1,true);drive(18,0);drive(60,0,true);
 expect(p.mode).toBe('walk');expect(p.y).toBeCloseTo(22.15);
 w.yaw=0;drive(25,1,true);drive(72,1,true);
 expect(p.mode).toBe('glide');
 for(const mode of ['mantle','climb','hang','glide'])expect(states.has(mode)).toBe(true);
 expect(gate.corrections).toBe(0);
 expect(gate['peers'].get('peer')?.actor.traversal?.mode).toBe('glide');
 drive(120,1,true);
 expect(w.isGrounded).toBe(true);expect(p.mode).toBe('walk');
 expect(gate.corrections).toBe(0);
 message({rows:[['peer',p.x,p.z,{...pose(p),handY:900}]]});
 expect(gate['peers'].size).toBe(0);
 gate.dispose();w.dispose();
});

test('solo mastery dive follows the stream bed and forces ascent with breath remaining',()=>{
 const {w,t,step}=fixture('?traverse&mastery',()=>-3.9);
 w.teleport(108,-94,0);step();step(1,true);
 for(let i=0;i<130;i++)step();
 expect(w.y).toBeLessThan(-3.2);expect(t.mode).toBe('dive');
 expect(w.actor.soldier.swimming).toBe(true);
 w.pitch=.85;
 for(let i=0;i<40;i++)step(1);
 expect(w.y).toBeGreaterThan(-3);
 w.pitch=0;
 for(let i=0;i<1360;i++)step();
 expect(t.mode).toBe('swim');expect(t.breath).toBeGreaterThan(0);
 expect(w.y).toBeCloseTo(-1.14);
 w.dispose();
});
test('mastery glider uses thermal lift and steering before folding',()=>{
 const {w,t,step}=fixture('?traverse&mastery');
 w.teleport(-4,82,0);w.y=23;step();step(0,true);
 for(let i=0;i<26;i++)step(0,false,.5);
 expect(t.mode).toBe('glide');expect(w.y).toBeGreaterThan(23);expect(t.bank).toBeGreaterThan(.05);
 step(0,true);expect(t.mode).toBe('fall');
 w.dispose();
});
test('downhill Dodge enters a steerable slide and brakes on Back',()=>{
 const {w,t,step}=fixture('?traverse&mastery',(x,z)=>8+(z-65)*.53);
 w.teleport(-4,65,0);step();step(1,false,0,true);
 for(let i=0;i<20;i++)step(1);
 expect(t.mode).toBe('slide');expect(w.z).toBeLessThan(63.5);
 step(-1);expect(t.mode).toBe('walk');
 w.dispose();
});
test('mount uses seated rig without replacing the ground controller',()=>{
 const {w,t,step}=fixture('?traverse&mastery');
 w.teleport(-4,89,0);w.ride={speed:7,height:1.32,bob:.04,yaw:0};
 for(let i=0;i<40;i++)step(1,true,0,true,true);
 expect(t.mode).toBe('walk');expect(w.isGrounded).toBe(true);
 expect(w.actor.mounted).toBe(true);expect(w.ride.sprint).toBe(true);
 expect(w.actor.root.position.y).toBeCloseTo(w.y+1.36);
 w.ride=undefined;step();expect(w.actor.mounted).toBe(false);
 w.dispose();
});

test('mastery remains off in the vertical host and outside the loopback development origin',()=>{
 const shared=fixture('?gateQA&traverse&mastery&verticalQA');
 expect(shared.t.mastery).toBe(false);shared.w.dispose();
 const solo=fixture('?traverse&mastery');expect(solo.t.mastery).toBe(true);
 vi.stubGlobal('location',{search:'?traverse&mastery',hostname:'example.invalid'});
 const remote=new Walker(solo.game);
 expect(remote.traversal?.mastery).toBe(false);
 remote.dispose();solo.w.dispose();
});
test('scrambling uses the ground gait, follows the height field and exits under normal gravity',()=>{
 const {w,t,step}=fixture('?traverse&mastery',(x,z)=>8+(65-z)*.56);
 w.teleport(-4,65,0);step(1,true);
 for(let i=0;i<30;i++)step(1);
 expect(t.scrambling).toBe(true);expect(w.actor.soldier.airborne).toBe(false);
 expect(w.y).toBeCloseTo(8+(65-w.z)*.56);expect(w.y).toBeGreaterThan(8.5);
 step(0,false,0,true);step();expect(t.scrambling).toBe(false);expect(w.isGrounded).toBe(true);
 w.dispose();
});
test('thermal lift tapers at altitude, weakens in rain and shuts off on a room transition',()=>{
 const sample=(y:number,rain:boolean)=>{
   const {w,t,step,game,camp}=fixture('?traverse&mastery');
   w.teleport(-4,82,0);w.y=y;step();if(rain)(game as any).wx='rain';
   step(0,true);expect(t.mode).toBe('glide');const lift=t.lift;
   camp.livingOnline=true;step();expect(t.lift).toBe(0);expect(t.ready).toBe(false);
   w.dispose();return lift;
 };
 const clear=sample(23,false);
 expect(clear).toBeGreaterThan(5);expect(sample(23,true)).toBeLessThan(clear);
 expect(sample(35,false)).toBe(0);
});
test('a shallow bed blocks diving, and manual ascent recovers the original swim line',()=>{
 for(const bed of [-1.7,-3.9]){
   const {w,t,step,game}=fixture('?traverse&mastery',()=>bed);
   w.teleport(108,-94,0);step();step(0,true);
   for(let i=0;i<120;i++)step();
   if(bed===-1.7)expect(t.mode).toBe('swim');
   else{
     expect(t.mode).toBe('dive');expect(game.gr.camera.position.y).toBeLessThan(0);
     step(0,true);for(let i=0;i<94;i++)step();
     expect(t.mode).toBe('swim');expect(w.y).toBeCloseTo(-1.14);
     expect(game.gr.camera.position.y).toBeGreaterThan(0);
   }
   w.dispose();
 }
});

test('a diver cannot swim under a solid beam and remains free to surface',()=>{
 const {w,t,step,col}=fixture('?traverse&mastery',()=>-3.9);
 w.teleport(108,-94,0);step();step(0,true);
 for(let i=0;i<130;i++)step();
 col.addBox(108,-96,2,.45,0,-1.25,.35);
 for(let i=0;i<90;i++)step(1);
 expect(t.mode).toBe('dive');expect(w.z).toBeGreaterThan(-95.55);
 step(0,true);for(let i=0;i<90;i++)step();
 expect(t.mode).toBe('swim');expect(w.y).toBeCloseTo(-1.14);
 w.dispose();
});

test.each([false,true])('broken crossing and bell puzzle share the hunter record without duplicate payouts (older keepsakes %s)',async older=>{
 const {FloodVault}=await import('../src/living/FloodVault');
 const {FieldNotes}=await import('../src/living/FieldNotes');
 const {loadHunter}=await import('../src/core/Hunts');
 const store=new Map<string,string>();
 vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)});
 const {w,game,step,camp}=fixture('?traverse&mastery',(_,z)=>z< -140?1.15:-3.9);
 const notes=new FieldNotes(()=>camp.livingOnline,()=>{});
 if(older){expect(notes.find(12)).toBe(true);expect(notes.find(29)).toBe(true);}
 Object.assign(camp,{fieldLab:{notes}});
 Object.assign(game.audio,{play(){},award(){}});
 vi.stubGlobal('document',{createElement(){return {style:{},remove(){}};},createElementNS(){return {addEventListener(){},removeEventListener(){}};}});
 const before=game.gr.scene.children.length;
 const vault=new FloodVault(game,w,{append(){}} as HTMLElement);
 w.teleport(120,-145,0);for(let i=0;i<250;i++)step(1);
 expect(vault.use()).toContain('star');
 notes.find(12); // A quartermaster keepsake alone cannot bypass the drowned clue.
 expect(vault.use()).toContain('star');
 w.teleport(108,-92.82,0);step();step(0,true);
 for(let i=0;i<115;i++)step();
 expect(vault.use()).toContain('Supply Corps star');
 expect(loadHunter().fieldBook?.found).toEqual(older?[12,29]:[12]);
 expect(loadHunter().fieldBook?.observations).toBe(256);
 w.teleport(120,-145,0);for(let i=0;i<250;i++)step(1);
 expect(vault.use()).toContain('One note');
 vault.tick(9,true);
 expect(vault.use()).toContain('One note');
 expect(vault.use()).toContain('Two notes');
 expect(vault.use()).toContain('Ferryman');
 const result=loadHunter();
 expect(result.fieldBook?.observations).toBe(768);
 expect(result.fieldBook?.found).toEqual([12,29]);expect(result.works.counts.ore).toBe(1);expect(result.fieldBook?.observations).toBe(768);
 for(let i=0;i<3;i++)vault.use();
 expect(loadHunter()).toEqual(result);
 expect(new FieldNotes(()=>false,()=>{}).book.found).toEqual([12,29]);
 camp.livingOnline=true;
 expect(vault.prompt()).toBeUndefined();expect(vault.use()).toBe('');
 vault.dispose();expect(game.gr.scene.children.length).toBe(before);w.dispose();
});
