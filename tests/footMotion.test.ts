import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Raycaster, Vector3 } from 'three/webgpu';
import { damp } from '../src/core/math';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { PlayerController } from '../src/player/PlayerController';
import { DODGE } from '../src/sim/MovementActions';
import { STAMINA } from '../src/config';
import { AIState } from '../src/sim/AI';
import { roomPoint } from '../src/world/Indoor';
import { cleanup, match, seed, world } from './harness';

function scene(map='valley', pace: 'arcade' | 'tactical' | 'simulation'='tactical') {
  seed(931);
  const w=world(map);
  const m=match(w,{teamSize:6,vehicles:false,events:false,pace});
  const p=m.player, keys=new Set<string>(), hits=new Set<string>();
  const input={ active:true, buttons:[], btnPressed:[], mouseDX:0, mouseDY:0, moveX:0, moveY:0,
    down:(k:string)=>keys.has(k), hit:(k:string)=>hits.has(k) };
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  for(const s of m.soldiers) s.respawnT=999;
  m.spawn(p,'hq');
  pc.yaw=0;
  function box(...args:Parameters<typeof m.col.addBox>) {
    const collider=m.col.addBox(...args);
    onTestFinished(()=>m.col.remove(collider));
  }
  // A test floor above all scenery, using the same collision grid as buildings.
  box(0,0,30,30,0,79.9,80);
  p.pos.set(0,80,0);
  const frame=(dt=1/60)=>{
    pc.update(dt); m.time+=dt; hits.clear();
  };
  onTestFinished(()=>cleanup(w,m));
  return {m,p,pc,keys,hits,frame,box};
}

test.each(['arcade','tactical','simulation'] as const)('%s response and braking stay consistent across refresh rates',pace=>{
  const stops:number[]=[];
  for(const hz of [20,60,120]) {
    const {p,pc,keys,frame}=scene('valley',pace);
    keys.add('KeyW'); keys.add('ShiftLeft');
    frame(1/hz);
    expect(p.speed).toBeGreaterThan(0);
    expect(p.speed).toBeLessThan(5);
    for(let i=1;i<hz;i++)frame(1/hz);
    expect(p.speed).toBeGreaterThan(6);
    const start=p.pos.z;
    keys.clear();
    for(let i=0;i<hz/2;i++)frame(1/hz);
    expect(pc.velZ).toBe(0);
    stops.push(start-p.pos.z);
    expect(stops.at(-1)).toBeGreaterThan(.16);
    expect(stops.at(-1)).toBeLessThan(.4);
  }
  expect(Math.max(...stops)-Math.min(...stops)).toBeLessThan(.002);
});

test('wall contacts cancel stored velocity and gait events but preserve tangential motion',()=>{
  const {m,p,pc,keys,frame,box}=scene();
  box(0,-2,10,.03,0,80,84);
  const contacts:number[]=[];
  m.ev.on('step',()=>contacts.push(p.gait.contact));
  keys.add('KeyW'); keys.add('ShiftLeft');
  for(let i=0;i<12;i++) frame(.075);
  const phase=p.walkPhase, n=contacts.length;
  for(let i=0;i<10;i++) frame(.075);
  expect(p.pos.z).toBeCloseTo(-1.57);
  expect(pc.velZ).toBeCloseTo(0);
  expect(p.gait.requestedZ).toBeLessThan(-6);
  expect(p.gait.speed).toBeCloseTo(0);
  expect(p.walkPhase).toBe(phase);
  expect(contacts).toHaveLength(n);
  keys.add('KeyD');
  for(let i=0;i<20;i++)frame();
  expect(p.pos.z).toBeCloseTo(-1.57);
  expect(p.pos.x).toBeGreaterThan(1);
  expect(contacts.length).toBeGreaterThan(n);
  expect(contacts.every(i=>i===0||i===1)).toBe(true);
});

test('forward crouch covers one 1.26 m cycle in two seconds after acceleration',()=>{
  const {p,keys,frame}=scene();
  keys.add('ControlLeft'); keys.add('KeyW');
  for(let i=0;i<60;i++)frame();
  const z=p.pos.z,phase=p.walkPhase;
  for(let i=0;i<120;i++)frame();
  expect(p.crouch).toBe(true);
  expect(z-p.pos.z).toBeCloseTo(1.26,2);
  expect(p.walkPhase-phase).toBeCloseTo(2*Math.PI,2);
});

test('a crouched player keeps head clearance until the whole collision footprint is clear',()=>{
  const {p,keys,frame,box}=scene();
  keys.add('ControlLeft'); frame();
  box(0,0,2,1,0,81.31,81.45);
  keys.clear(); keys.add('KeyW');
  // Check the edge of the overhang by distance, independent of walk speed.
  for(let i=0;i<130&&p.pos.z>-.98;i++)frame();
  expect(p.pos.z).toBeLessThanOrEqual(-.98);
  expect(p.crouch).toBe(true);
  expect(Math.abs(p.pos.x)).toBeLessThan(.001);
  for(let i=0;i<60;i++)frame();
  expect(p.pos.z).toBeLessThan(-1.4);
  expect(p.crouch).toBe(false);
});

test.each([20,30,60,120])('dodge has a fixed world direction, distance and recovery at %i Hz', hz=>{
  const {m,p,pc,hits,frame}=scene();
  // No direction is a backstep. Turning the view must not steer a second burst.
  let catches=0;
  m.ev.on('step',()=>catches++);
  hits.add('Backslash');
  for(let i=0;i<hz/2;i++){
    if(i===2)pc.yaw=Math.PI/2;
    frame(1/hz);
    if((i+1)/hz < DODGE.duration) {
      expect(p.gait.mode).toBe('dodge');
      expect(p.gait.contact).toBe(-1);
      if(i===2)expect(p.gait.dodgeSide).toBeCloseTo(-1);
    }
  }
  expect(p.gait.dodge).toBe(0);
  expect(p.gait.mode).toBe('idle');
  expect(p.walkPhase).toBe(0);
  expect(catches).toBe(1);
  expect(p.pos.z).toBeCloseTo(3.01275,5);
  expect(p.pos.x).toBeCloseTo(0);
  expect(p.stamina).toBeCloseTo(1-STAMINA.dodge*m.pace.exertion);
  hits.add('Backslash'); frame(1/hz);
  expect(p.gait.mode).toBe('idle');
  for(let i=0;i<hz/2;i++)frame(1/hz);
  hits.add('Backslash'); frame(1/hz);
  expect(p.gait.mode).toBe('dodge');
  expect(p.pos.x).toBeGreaterThan(0);
});

test('diagonal dodge preserves the slide along a thin wall and never stores burst velocity',()=>{
  const {p,pc,keys,hits,frame,box}=scene();
  box(0,-1.15,8,.02,0,80,84);
  keys.add('KeyW'); keys.add('KeyD'); hits.add('Backslash');
  frame(.05);
  expect(p.gait.dodgeSide).toBeCloseTo(Math.SQRT1_2);
  expect(p.gait.dodgeForward).toBeCloseTo(Math.SQRT1_2);
  keys.clear();
  for(let i=0;i<9;i++)frame(.05);
  expect(p.pos.z).toBeCloseTo(-.73);
  expect(p.pos.x).toBeGreaterThan(2);
  expect(p.pos.x).toBeLessThan(2.35);
  expect(pc.velZ).toBeCloseTo(0);
  expect(pc.velX).toBeCloseTo(0);
});

test('two quick presses rebound once, preserve the lead leg and rearm only on landing',()=>{
  const {m,p,pc,hits,frame}=scene();
  let jumps=0;
  m.ev.on('jump',()=>jumps++);
  hits.add('Space'); hits.add('Backslash'); frame();
  const lead=p.gait.airLead, energy=p.stamina;
  hits.add('Space'); hits.add('Backslash'); frame();
  expect(p.stamina).toBeCloseTo(energy);
  for(let i=2;i<42;i++) {
    if(i===19)hits.add('Space');
    frame();
    expect(p.gait.airLead).toBe(lead);
    expect(p.gait.dodge).toBe(0);
  }
  expect(jumps).toBe(2);
  expect(p.stamina).toBeCloseTo(energy-STAMINA.jump*m.pace.exertion);
  expect(p.gait.mode).toBe('fall');
  for(let i=0;i<20&&!pc.onGround;i++)frame();
  expect(pc.onGround).toBe(true);
  hits.add('Space');
  for(let i=0;i<6;i++)frame();
  expect(jumps).toBe(3);
  expect(p.gait.mode).toBe('takeoff');
  expect(p.gait.landing).toBe(0);
});

test('a winded player can still leave the ground without buying an air jump',()=>{
  const {m,p,pc,hits,frame}=scene();
  p.stamina=.01;
  let jumps=0;
  m.ev.on('jump',()=>jumps++);
  for (let i=0;i<50;i++) {
    if (!i || i===17) hits.add('Space');
    frame();
  }
  expect(p.winded).toBe(true);
  expect(jumps).toBe(1);
  expect(pc.onGround).toBe(true);
});

test('a second jump under a ceiling stops at the lintel and charges exactly once',()=>{
  const {m,p,pc,hits,frame,box}=scene();
  box(0,0,4,4,0,82.95,83.1);
  let highest=0, lands=0;
  m.ev.on('land',()=>lands++);
  for(let i=0;i<78;i++) {
    if (i===0 || i===19 || i===26) hits.add('Space');
    frame();
    highest=Math.max(highest,p.pos.y);
  }
  expect(highest).toBeCloseTo(81.2,4);
  expect(p.stamina).toBeCloseTo(1-2*STAMINA.jump*m.pace.exertion);
  expect(lands).toBe(1);
  expect(pc.onGround).toBe(true);
});

test('air kicks stop at thin walls, cost one dodge and cannot be chained',()=>{
  const {m,p,pc,hits,keys,frame,box}=scene();
  p.cls='crewman';
  box(1,0,.02,8,0,80,85);
  hits.add('Space');
  for(let i=0;i<12;i++)frame();
  keys.add('KeyD'); hits.add('Backslash');
  frame(.05);
  expect(p.pos.x).toBeGreaterThan(.45);
  frame(.05);
  expect(p.pos.x).toBeCloseTo(.58,3);
  expect(pc.velX).toBeCloseTo(0);
  keys.clear(); keys.add('KeyA'); hits.add('Backslash'); frame();
  expect(pc.velX).toBeGreaterThan(-1);
  expect(p.stamina).toBeCloseTo(1-(STAMINA.jump+STAMINA.dodge)*m.pace.exertion);
});

test('an exhausted or prone player cannot dodge and losing control ends a bound',()=>{
  const {m,p,hits,frame}=scene();
  p.stamina=.03; hits.add('Backslash'); frame();
  expect(p.pos.z).toBe(0);
  p.stamina=1; hits.add('KeyH'); hits.add('Backslash'); frame();
  expect(p.prone).toBe(true);
  expect(p.pos.z).toBe(0);
  hits.add('KeyH'); hits.add('Backslash'); frame();
  expect(p.gait.mode).toBe('dodge');
  m.ev.emit('control',{player:p});
  const z=p.pos.z;
  frame();
  expect(p.pos.z).toBe(z);
  expect(p.gait.dodge).toBe(0);
});

test('jump apex, landing and ceiling collisions use vertical velocity',()=>{
  const {m,p,pc,hits,frame,box}=scene();
  let lands=0;
  m.ev.on('land',()=>lands++);
  const apex=()=>{
    hits.add('Space');
    let height=0;
    for(let i=0;i<50;i++){ frame(); height=Math.max(height,p.pos.y-80); }
    expect(pc.onGround).toBe(true);
    expect(p.airborne).toBe(false);
    return height;
  };
  expect(apex()).toBeCloseTo(5.5**2/34,2);
  expect(lands).toBe(1);
  box(0,0,3,3,0,82.05,82.1);
  expect(apex()).toBeCloseTo(.30,2);
  expect(lands).toBe(1);
});

test.each([-.45,0,.45])('ladder alignment, crest transfer and release at approach angle %f',angle=>{
  const {m,p,pc,keys,frame,hits,box}=scene();
  const ladder={x:0,y0:80,y1:82.72,z:0,yaw:0};
  m.dyn.ladders.push(ladder);
  onTestFinished(()=>m.dyn.ladders.splice(m.dyn.ladders.indexOf(ladder),1));
  box(0,-4,3,3.6,0,82.54,82.72);
  p.pos.set(.25,80,.55); pc.yaw=angle;
  keys.add('KeyW');
  for(let i=0;i<92;i++) {
    const before=p.pos.clone(); frame();
    expect(p.pos.distanceTo(before)).toBeLessThan(.18);
    if (i===30) { expect(p.ladder).toBe(ladder); expect(p.yaw).toBeCloseTo(0); }
  }
  expect(p.pos.y).toBeCloseTo(ladder.y1);
  expect(p.climbing).toBe(false);
  expect(p.ladder).toBeUndefined();
  p.pos.set(0,80,.4); frame();
  hits.add('Space'); frame();
  expect(p.airborne).toBe(true);
  expect(p.climbing).toBe(false);
  expect(p.ladder).toBeUndefined();
});

test('vault keeps the obstacle contact fixed then releases it on landing',()=>{
  const {p,hits,keys,frame,box}=scene();
  box(0,-.86,2,.12,0,80,81.1);
  keys.add('KeyW'); hits.add('Space'); frame();
  const anchor=p.vaultPoint;
  expect(anchor?.y).toBeCloseTo(81.1);
  for(let i=0;i<14;i++){frame(); expect(p.vaultPoint).toBe(anchor);}
  for(let i=0;i<60;i++)frame();
  expect(p.vaultPoint).toBeUndefined();
  expect(p.pos.z).toBeLessThan(-1.4);
  expect(p.airborne).toBe(false);
  expect(p.pos.y).toBeCloseTo(80);
});

test.each(['oakheart','sunstone','frostwatch'])('%s player ascends and descends all eight gallery risers',id=>{
  const {p,m,pc,keys,frame}=scene(id);
  const room=m.dyn.indoor.rooms.find(r=>r.gallery)!;
  const start=roomPoint(room,-2.48,1.75);
  p.pos.set(start.x,room.y,start.z);
  p.pos.y=m.groundAt(start.x,start.z,p.pos.y);
  pc.yaw=room.yaw;
  for(const direction of [1,-1]){
    keys.clear(); keys.add(direction>0?'KeyW':'KeyS');
    let count=0;
    for(let i=0;i<110 && count<8;i++) {
      const old=p.pos.y;
      frame(1/60);
      const rise=direction*(p.pos.y-old);
      if (rise>.10) count++;
      expect(Math.abs(rise)).toBeLessThan(.46);
      expect(p.airborne).toBe(false);
    }
    expect(count).toBe(8);
    expect(p.pos.y-room.y).toBeCloseTo(direction>0?2.88:0,0);
    if(direction>0){
      // A solid decorative cornice used to cross the player's waist despite
      // the unblocked collision grid. Check the actual rendered triangles.
      const scenery=world(id).builder.scenery;
      scenery.updateMatrixWorld(true);
      const ray=new Raycaster(p.pos.clone().add(new Vector3(0,1.74,0)),new Vector3(0,-1,0),0,1.7);
      expect(ray.intersectObject(scenery,true).length).toBe(0);
    }
  }
});

test('idle squadmates separate from an exact overlap and settle without jitter',()=>{
  const {p,m}=scene();
  const [a,b]=m.teams[p.team].filter(s=>s.ai);
  for (const q of [a,b]) {
    m.spawn(q,'hq'); q.pos.set(5,80,5);
    q.ai!.thinkT=100; q.ai!.state=AIState.Idle;
  }
  for(let i=0;i<90;i++)m.ai.update(1/60);
  expect(a.pos.distanceTo(b.pos)).toBeGreaterThan(.75);
  expect(a.speed+b.speed).toBeLessThan(.02);
});

test('the player crosses broken masonry, braces against a remaining wall and settles both boots',()=>{
  const {m,p,pc,keys,frame,box}=scene();
  // Staggered pieces and gaps leave the two boot lanes on different heights.
  // Each box is physical, shared by the controller and the render probes.
  for (const [x,z,halfW,halfD,yaw,height] of [
    [-.15,-.96,.47,.36,.16,.08], [.23,-1.53,.37,.29,-.18,.16],
    [-.28,-2.14,.44,.36,.22,.24], [.25,-2.36,.31,.27,-.32,.11],
    [.12,-3.32,.53,.39,-.13,.18], [-.18,-4.04,.43,.31,.22,.09],
    [.23,-4.93,.46,.4,.29,.21], [-.26,-5.35,.36,.25,-.12,.14],
    [-.12,-6.18,.44,.33,-.21,.24], [.15,-6.85,.46,.38,.16,.12],
  ]) box(x,z,halfW,halfD,yaw,80,80+height);
  box(0,-8.6,2,.12,0,80,82);

  const rig=new CharacterRig(p,null), dt=1/60;
  const ground=(x:number,z:number,y=p.pos.y)=>m.groundAt(x,z,y);
  const pose={dt, t:0, move:0, lie:0, crouch:0, prone:0, kick:0, reviving:false, ground};
  const prior=[new Vector3(),new Vector3()], planted=[false,false], point=new Vector3();
  const slips:number[]=[], vertexErrors:number[]=[];
  const heights=new Set<number>();
  let loaded=0;
  function tick(){
    const y=p.pos.y;
    frame(dt);
    expect(pc.onGround).toBe(true);
    expect(Math.abs(p.pos.y-y)).toBeLessThan(.241);
    heights.add(Math.round((p.pos.y-80)*100));
    pose.t=m.time;
    pose.move=damp(pose.move,Math.min(1,p.gait.speed/3.4),13,dt);
    rig.root.position.copy(p.pos);
    rig.root.rotation.y=p.yaw;
    rig.update(p,pose);
    rig.root.updateMatrixWorld(true);
    for(let i=0;i<2;i++){
      const boot=rig.boot[i], active=rig.support[i].planted;
      if(active){
        point.set(0,0,-.05).applyMatrix4(boot.matrixWorld);
        if(point.y>80.06)loaded++;
        if(planted[i] && p.gait.speed>.1)slips.push(point.distanceTo(prior[i]));
        prior[i].copy(point);
        // An overhanging toe can sit above a lower fragment. Measure the
        // lowest signed clearance among all transformed outsole vertices.
        if (p.gait.speed>.1){
          const vertices=boot.geometry.getAttribute('position');
          let gap=Infinity;
          for(let j=0;j<vertices.count;j++){
            if(Math.abs(vertices.getY(j))>.0001)continue;
            point.fromBufferAttribute(vertices,j).applyMatrix4(boot.matrixWorld);
            gap=Math.min(gap,point.y-ground(point.x,point.z));
          }
          vertexErrors.push(Math.abs(gap));
        }
      }
      planted[i]=active;
    }
  }
  keys.add('KeyW');
  for(let i=0;i<114;i++)tick();
  const stopped=p.walkPhase;
  for(let i=0;i<30;i++)tick();
  expect(p.gait.requestedZ).toBeLessThan(-4);
  expect(p.pos.z).toBeCloseTo(-8.08,3);
  keys.clear();
  for(let i=0;i<28;i++)tick();
  expect(p.walkPhase).toBe(stopped);
  expect(p.gait.mode).toBe('idle');
  expect(planted).toEqual([true,true]);
  expect(heights.size).toBeGreaterThan(7);
  expect(loaded).toBeGreaterThan(35);
  expect(slips.length).toBeGreaterThan(60);
  expect(Math.max(...slips)).toBeLessThan(.003);
  expect(vertexErrors.length).toBeGreaterThan(75);
  expect(Math.max(...vertexErrors)).toBeLessThan(.003);
});
