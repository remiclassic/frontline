import {test,expect} from 'vitest';
import {frostExits,frostHaven,FROSTFALL} from '../src/world/Frostfall';
import {frostBattle,type FrostOrder} from '../src/sim/Frostfall';
import {frostRescues} from '../src/sim/FrostRescue';
import {Match} from '../src/sim/Match';
import {world,seed,run} from './harness';

function rescueRun(i=0,options:Partial<FrostOrder>={}){
  const w=world('frostfall',FROSTFALL),rescue=frostRescues[i];
  const entry={x:rescue.x+1.4,y:rescue.y,z:rescue.z};
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:{...frostBattle(),time:'night'},frostfall:{entry,rescue,...options}},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}

// Feed resolved foot positions to the real escort without allowing a
// random patrol in an adjacent street to contaminate the panic timings.
function travel(m:Match,route:number[][],rest=0){
  const e=m.frostfall!.escort!,p=m.player.pos,dt=1/60;
  function step(){
    const {x,y,z}=e.pos;
    m.time+=dt;e.tick(dt);
    if(Math.hypot(e.pos.x-x,e.pos.y-y,e.pos.z-z)>9*dt)throw Error('Escort jumped');
    if(m.col.resolveCircle({...e.pos},.26,e.pos.y,1.28))throw Error('Escort clipped a wall');
  }
  for(const [x,z] of route){
    const dx=x-p.x,dz=z-p.z,n=Math.ceil(Math.hypot(dx,dz)/(7.7*dt));
    for(let i=0;i<n;i++){
      p.x+=dx/n;p.z+=dz/n;
      p.y=m.groundAt(p.x,p.z,p.y);
      step();
    }
  }
  for(let i=0;i<rest/dt;i++)step();
}

test('each rescue starts hidden in its own building and retraces the turn through the doorway',()=>{
  for(let i=0;i<frostRescues.length;i++){
    const m=rescueRun(i),e=m.frostfall!.escort!,p=m.player.pos;
    try{
      expect(e.phase).toBe('hiding');
      expect(e.travelTo(p)).toBe(false);
      p.y+=1;
      expect(e.join()).toBe(false);
      p.y-=1;
      expect(e.join()).toBe(true);
      expect(e.join()).toBe(false);
      const z=i===1?-200:0,x=p.x;
      travel(m,[[x,z],[x+6,z]],1.5);
      expect(e.distance,e.rescue.person).toBeLessThan(1.5);
      expect(e.stride).toBeGreaterThan(24);
      expect(e.inside(p,2)).toBe(true);
      expect(e.inside({...p,y:3},2)).toBe(false);
      const exit=frostExits[i===1?3:1];
      travel(m,[[exit.x,z],[exit.x,exit.z]],2);
      expect(e.inside(exit,exit.route.radius),e.rescue.person).toBe(true);
    }finally{m.disposeBattleObjects();}
  }
});

test('escort climbs the landing, resumes a frightened pause and catches up under repeated fighting',()=>{
  let m=rescueRun();
  try{
    const e=m.frostfall!.escort!;
    expect(e.join()).toBe(true);
    travel(m,[[-75,-19.3],[-80,-19.3],[-80,-30.7],[-75,-30.7]],1);
    expect(e.pos.y).toBeCloseTo(12);
    expect(e.distance).toBeLessThan(1.5);
    m.player.lastShotT=m.time;
    travel(m,[[-75,-25]]);
    expect(e.following).toBe(true);
    expect(e.phase).toBe('frightened');
    const resume=JSON.parse(JSON.stringify(m.frostfall!.snapshot()));
    expect(resume.escort.trail.length).toBeGreaterThan(1);
    const entry=m.player.pos.clone();
    m.disposeBattleObjects();
    m=rescueRun(0,{resume,entry,recruited:true});
    const restored=m.frostfall!.escort!;
    expect(restored.pos).toEqual(e.pos);
    expect(restored.phase).toBe('frightened');
    for(let i=0;i<16;i++){
      m.player.lastShotT=m.time;
      travel(m,[],.25);
    }
    expect(restored.distance).toBeLessThan(1.5);
    expect(restored.phase).toBe('following');
    travel(m,[[-75,-30.7],[-80,-30.7],[-80,-19.3],[-75,-19.3],[-75,-8]],1);
    expect(restored.pos.y).toBeCloseTo(8);
    expect(restored.distance).toBeLessThan(1.5);
  }finally{m.disposeBattleObjects();}
});

test('interrupted recruitment recovers alongside the player and takes the ramp to the correct extraction level',()=>{
  const m=rescueRun(1,{recruited:true,entry:{x:0,y:8,z:-92}});
  try{
    const e=m.frostfall!.escort!,exit=frostExits[2];
    expect(e.following).toBe(true);
    expect(e.distance).toBeLessThan(1);
    travel(m,[[0,-35]],1.5);
    expect(e.inside(exit,exit.route.radius)).toBe(true);
    expect(e.distance).toBeLessThan(1.5);
    expect(e.travelTo({x:9,y:3,z:-165})).toBe(true);
    expect(e.snapshot()?.trail).toHaveLength(0);
    expect(e.inside(exit,exit.route.radius)).toBe(false);
  }finally{m.disposeBattleObjects();}
});

test('the civilian walks around a new roadblock while the leader waits beyond it',()=>{
  const m=rescueRun(2,{recruited:true,entry:{x:100,y:8,z:-250}});
  const e=m.frostfall!.escort!;
  m.player.lastShotT=0;
  travel(m,[[100,-240]]);
  const obstacle=m.col.addBox(100,-246,1.5,.3,0,8,10);
  try{
    expect(e.phase).toBe('frightened');
    travel(m,[],6);
    expect(e.distance).toBeLessThan(1.5);
    expect(e.stride).toBeGreaterThan(9);
  }finally{m.col.remove(obstacle);m.disposeBattleObjects();}
});

test('both escorts follow from Lantern Yard through Finch to East Convoy',()=>{
  const initial=Math.random,w=world('frostfall',FROSTFALL);
  seed(704);
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:frostBattle(),frostfall:{entry:frostHaven,squad:true}},w.builder.vehicleSpawns,w.builder.dyn);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    const tick=1/60,p=m.player;
    m.update(tick);
    for(const s of m.soldiers)if(!m.squad.includes(s)){m.kill(s);s.respawnT=Infinity;}
    for(const b of m.frostfall!.wild.beasts)b.hp=0;
    for(const [x,z] of [[0,95],[-25,95],[-25,77],[-25,94],[0,94],[14,100],[100,100]]){
      const dx=x-p.pos.x,dz=z-p.pos.z,n=Math.ceil(Math.hypot(dx,dz)/(7.4*tick));
      p.yaw=Math.atan2(-dx,-dz);
      for(let i=0;i<n;i++){p.pos.x+=dx/n;p.pos.z+=dz/n;m.update(tick);}
      if(z===77)run(m,1.6,tick);
    }
    run(m,36-m.time,tick);
    expect(m.squad).toHaveLength(3);
    for(const ally of m.squad.slice(1))expect(ally.pos.distanceTo(p.pos)).toBeLessThan(10);
  }finally{
    m.disposeBattleObjects();
    Math.random=initial;
  }
});
