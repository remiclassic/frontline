import { expect, it, onTestFinished, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { BattleFilm } from '../src/core/BattleFilm';
import { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import type { Collider } from '../src/world/Colliders';
import { cleanup, match, world } from './harness';

function scene() {
  const w=world('valley'),m=match(w,{teamSize:4,vehicles:false}),s=m.player;
  const objects:Collider[]=[];
  const box=(x:number,z:number,sx:number,sz:number,base=80,top=85,yaw=0)=>{
    const q=m.col.addBox(x,z,sx,sz,yaw,base,top);
    objects.push(q);
    return q;
  };
  const held=new Set<string>(),hit=new Set<string>();
  const input={active:true,touchMode:false,buttons:[false,false,false],btnPressed:[false,false,false],
    mouseDX:0,mouseDY:0,moveX:0,moveY:0,down:(k:string)=>held.has(k),hit:(k:string)=>hit.has(k)};
  const camera=new PerspectiveCamera(78,16/9,.07),settings=new Settings();
  const pc=new PlayerController(m,input as unknown as Input,settings,camera);
  const shots:{start:Vector3,end:Vector3}[]=[];
  m.ev.on('shot',e=>{
    if(e.s===s)shots.push({start:new Vector3(e.ox,e.oy,e.oz),end:new Vector3(e.ex,e.ey,e.ez)});
  });
  m.spawn(s,'hq');
  box(0,0,20,20,79.9,80);
  s.pos.set(0,80,0);
  pc.yaw=pc.pitch=pc.switchT=0;
  pc.thirdPerson=false;
  function step(count=1) {
    for(let i=0;i<count;i++){
      pc.update(1/60);
      hit.clear();
      input.mouseDX=input.mouseDY=0;
      input.btnPressed.fill(false);
      s.cooldown=Math.max(0,s.cooldown-1/60);
      m.time+=1/60;
    }
    camera.updateMatrixWorld();
  }
  function shoot(){
    const ammo=s.slot.ammo;
    input.buttons[0]=input.btnPressed[0]=true;
    step();
    input.buttons[0]=false;
    expect(s.slot.ammo).toBe(ammo-1);
    return shots.at(-1)!;
  }
  onTestFinished(()=>{
    for(const o of objects)m.col.remove(o);
    cleanup(w,m);
    vi.restoreAllMocks();
  });
  return {m,s,pc,settings,camera,input,held,hit,box,step,shoot};
}

it('goes flat from sprint, crawls in either direction and fires from the moving sight',()=>{
  const {s,pc,camera,input,held,hit,step,shoot}=scene();
  held.add('KeyW');held.add('ShiftLeft');step(15);
  expect(s.sprinting).toBe(true);
  hit.add('KeyH');step(55);
  expect(s.gait.mode).toBe('crawl');
  expect(s.speed).toBeGreaterThan(.8);
  expect(s.speed).toBeLessThan(1.7);
  const z=s.pos.z,phase=s.walkPhase;
  held.clear();held.add('KeyS');
  input.buttons[2]=true;step(44);
  const shot=shoot();
  expect(s.pos.z).toBeGreaterThan(z+.4);
  expect(s.gait.forward).toBeLessThan(-.9);
  expect(s.walkPhase).toBeGreaterThan(phase);
  expect(pc.ads).toBeGreaterThan(.97);
  expect(shot.start.distanceTo(camera.position)).toBeLessThan(1e-6);
  expect(shot.start.z-s.pos.z).toBeCloseTo(-.55,3);
  expect(shot.start.y-s.pos.y).toBeCloseTo(.34,2);
  expect(s.prone).toBe(true);
  hit.add('KeyH');step(40);
  expect(s.prone).toBe(false);
  expect(camera.position.z).toBeCloseTo(s.pos.z,3);
});

it('keeps full touch-stick input low, blocks a premature stand and clears a low ceiling',()=>{
  const {s,pc,input,held,hit,box,step,shoot}=scene();
  box(0,-1.6,2,1,80.7,81.8);
  input.touchMode=true;input.moveY=1;
  held.add('ShiftLeft');hit.add('ShiftLeft');hit.add('KeyH');
  step(60);
  expect(s.prone && !s.sprinting).toBe(true);
  expect(shoot().start.y).toBeLessThan(80.6);
  hit.add('KeyH');step(12);
  expect(pc.proneToggle).toBe(false);
  expect(s.prone).toBe(true);
  step(115);
  expect(s.pos.z).toBeLessThan(-3);
  expect(s.prone).toBe(false);
});

it('retracts the prone eye and stops the crawl cycle when pressed into a wall',()=>{
  const {s,held,hit,box,step,shoot}=scene();
  const wall=box(0,-1,3,.08);
  held.add('KeyW');hit.add('KeyH');step(60);
  const phase=s.walkPhase,shot=shoot();
  expect(s.proneReach).toBeLessThan(.25);
  expect(shot.start.z).toBeGreaterThan(wall.z+wall.hz+.19);
  expect(shot.end.z).toBeCloseTo(wall.z+wall.hz,4);
  step(10);
  expect(s.walkPhase).toBe(phase);
  expect(s.speed).toBeLessThan(.001);
});

it.each([-1,1])('braces on side %i, looks up, fires and exposes the leaning head at the corner',side=>{
  const {m,s,pc,settings,camera,held,input,box,step,shoot}=scene();
  const key=side===1?'KeyZ':'KeyX';
  held.add(key);input.buttons[2]=true;step(48);
  const unbraced=pc.spread;
  expect(s.wallBrace).toBe(0);
  box(.49*side,0,.08,1.5);
  step(54);
  expect(s.wallSide).toBeCloseTo(side,3);
  expect(s.wallBrace).toBeGreaterThan(.98);
  expect(s.lean).toBeCloseTo(-side,3);
  expect(pc.spread).toBeLessThan(unbraced);
  expect(s.pos.x).toBeCloseTo(0,5);
  expect(m.trace(1-s.team,-side*.5,81.59,-4,0,0,1,8,null).head).toBe(true);
  expect(m.trace(1-s.team,0,81.66,-4,0,0,1,8,null).soldier).toBeNull();
  pc.thirdPerson=true;
  settings.data.shoulderAim=true;
  pc.pitch=1.32;
  vi.spyOn(Math,'random').mockReturnValue(0);
  const shot=shoot();
  expect(shot.start.x).toBeCloseTo(-side*.5,3);
  expect(shot.end.y).toBeGreaterThan(shot.start.y+10);
  expect(shot.end.clone().project(camera).distanceTo(pc.projectFocus(new Vector3()))).toBeLessThan(.01);
  expect(s.showBody).toBe(true);
  expect(camera.position.y-s.pos.y).toBeGreaterThan(.4);
  expect(camera.position.x*side).toBeLessThan(-.75);
  const replay=new BattleFilm(m);
  held.clear();step(40);
  expect(s.wallBrace).toBe(0);
  expect(Math.abs(s.lean)).toBeLessThan(.002);
  const pose=replay.sample(replay.start).people[m.soldiers.indexOf(s)];
  expect(pose.wallBrace).toBeGreaterThan(.98);
  expect(pose.wallSide).toBeCloseTo(side,3);
});

it('lets a crouched player peek at an edge while a shot from behind the same wall is blocked',()=>{
  const {s,pc,held,step,box,shoot}=scene();
  const cover=box(-.94,-.55,1,.09,80,82);
  held.add('ControlLeft');
  step(42);
  expect(shoot().end.z).toBeCloseTo(cover.z+cover.hz,4);
  held.add('KeyX');step(40);
  expect(s.crouch).toBe(true);
  expect(s.wallBrace).toBeGreaterThan(.95);
  expect(shoot().end.z).toBeLessThan(-3);
  expect(s.pos.lengthSq()).toBeCloseTo(80*80);
  held.clear();
  step(60);
  expect(pc.lean).toBe(0);
  expect(shoot().end.z).toBeCloseTo(cover.z+cover.hz,4);
});

it('supports a blocked shoulder against an angled wall without sending the lens through it',()=>{
  const {s,pc,camera,held,box,step,shoot}=scene();
  const a=Math.PI/4;
  pc.yaw=a;
  box(.48*Math.cos(a),-.48*Math.sin(a),.06,2,80,84,a);
  held.add('KeyX');step(48);
  expect(s.wallBrace).toBeGreaterThan(.98);
  expect(s.wallSide).toBeCloseTo(1,3);
  expect(camera.position.clone().setY(0).length()).toBeLessThan(.13);
  pc.pitch=1.28;
  expect(shoot().end.y).toBeGreaterThan(100);
  held.add('KeyZ');step(44);
  expect(s.lean).toBe(0);
  expect(s.wallBrace).toBe(0);
});

it('latches aimed D-pad lean without selecting equipment or switching seats on release',()=>{
  vi.stubGlobal('window',new EventTarget());vi.stubGlobal('document',new EventTarget());
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
  vi.stubGlobal('navigator',{getGamepads:()=>[{buttons,axes:[],connected:true,mapping:'standard'}]});
  onTestFinished(()=>vi.unstubAllGlobals());
  const inp=new Input({} as HTMLElement);
  inp.fakeLock=true;
  for(const index of [14,15]){
    const key=index===14?'KeyZ':'KeyX';
    buttons[6].value=1;buttons[index].pressed=true;
    inp.pollPad(.02);
    expect(inp.down(key)).toBe(true);
    inp.endFrame();buttons[6].value=0;
    inp.pollPad(.02);
    expect(inp.hit('Digit1')||inp.hit('Digit2')).toBe(false);
    inp.pollPad(.02,true);
    expect(inp.hit('KeyX')||inp.hit('KeyL')||inp.hit('Digit0')).toBe(false);
    buttons[index].pressed=false;inp.pollPad(.02);
    expect(inp.down(key)).toBe(false);
    buttons[index].pressed=true;inp.pollPad(.02);
    expect(inp.hit(index===14?'Digit1':'Digit2')).toBe(true);
    buttons[index].pressed=false;inp.pollPad(.02);inp.endFrame();
  }
});
