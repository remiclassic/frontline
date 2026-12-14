import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, seed, world } from './harness';

function scene() {
  seed(931);
  const w=world('titans-reach');
  const m=match(w,{mode:'breakthrough',teamSize:12,vehicles:false,events:false});
  onTestFinished(()=>cleanup(w,m));
  const p=m.player, keys=new Set<string>(), hits=new Set<string>();
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:(k:string)=>keys.has(k),hit:(k:string)=>hits.has(k)};
  const camera=new PerspectiveCamera();
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),camera);
  m.spawn(p,'hq');
  pc.yaw=0;
  pc.thirdPerson=true;
  const {platforms,units}=m.colossus!, u=units[0];
  u.yaw=0;
  const hand=u.palms[1];
  hand.set(-610,60,7);
  p.pos.copy(hand);
  const frame=()=>{
    const dt=1/60;
    m.time+=dt;
    platforms.update(dt);
    pc.update(dt);
    hits.clear();
  };
  return {p,pc,camera,keys,hits,frame,platforms,u,hand};
}

test('moving hand carries the player and camera without footsteps or running against the rim',()=>{
  const {p,pc,camera,keys,hits,frame,platforms,u,hand}=scene();
  platforms.attach(p,u,'palm');
  pc.pitch=1.22;
  for(let i=0;i<60;i++){
    hand.y+=.21;
    hand.x+=.15;
    frame();
    expect(p.pos.distanceTo(hand)).toBeLessThan(.001);
    expect(p.gait.speed).toBeLessThan(.001);
    expect(camera.position.y).toBeGreaterThan(hand.y);
    expect(p.airborne).toBe(false);
  }
  pc.pitch=0;
  keys.add('KeyW');
  for(let i=0;i<150;i++)frame();
  expect(p.pos.z-hand.z).toBeCloseTo(-4.3,4);
  expect(Math.abs(pc.velZ)).toBeLessThan(.001);
  expect(p.gait.speed).toBeLessThan(.001);
  keys.clear();
  hits.add('Space');
  frame();
  expect(p.airborne).toBe(true);
  for(let i=0;i<100;i++){hand.y-=.12;frame();}
  expect(p.airborne).toBe(false);
  expect(p.pos.y).toBeCloseTo(hand.y,4);
});

test('movement input cannot pull the character off the armor ladder or through the deck',()=>{
  const {p,pc,keys,hits,frame,platforms,u}=scene();
  p.pos.copy(u.ladder);
  platforms.attach(p,u,'ladder');
  keys.add('KeyW');
  for(let i=0;i<285;i++){
    hits.add('Space');
    frame();
    expect(p.climbing).toBe(true);
    expect(p.airborne).toBe(false);
    expect(p.gait.mode).toBe('ladder');
    expect(pc.velZ).toBe(0);
    expect(p.pos.y).toBeCloseTo(platforms.floor(p)!,5);
  }
  keys.clear();
  for(let i=0;i<30;i++)frame();
  expect(p.climbing).toBe(false);
  expect(platforms.riders.get(p)?.surface).toBe('deck');
  expect(p.pos.y).toBeCloseTo(u.deck.y,5);
});

test('rail movement eases around the control station without jerking the rider sideways',()=>{
  const {p,platforms,u}=scene();
  platforms.attach(p,u,'deck');
  p.pos.x+=6.3;
  p.pos.z-=3;
  for(let i=0;i<60;i++){
    const x=p.pos.x;
    p.pos.z-=.05;
    platforms.constrain(p);
    expect(Math.abs(p.pos.x-x)).toBeLessThan(.04);
  }
  expect(p.pos.x-u.deck.x).toBeCloseTo(5.8);
});

test('the final downward ladder step stays on the rider side of the rungs and refuses a sheer drop',()=>{
  const {p,platforms,u}=scene();
  u.pos.set(-607.4,32,0);
  u.deck.copy(u.pos).y+=42;
  u.ladder.set(-619.4,32,2);
  for(const cliff of [false,true]){
    if(cliff)u.ladder.y+=30;
    platforms.attach(p,u,'deck');
    platforms.attach(p,u,'ladder');
    for(let i=0;i<301;i++)platforms.update(1/60);
    expect(platforms.locked(p)).toBe(cliff);
    expect(p.pos.y).toBeCloseTo(u.ladder.y);
    expect(p.pos.x).toBeCloseTo(u.ladder.x-.6);
  }
});
