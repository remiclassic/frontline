import {afterEach,beforeEach,expect,test} from 'vitest';
import {FROSTFALL,frostEntries,frostExits,frostHaven,frostRefuge} from '../src/world/Frostfall';
import {frostBattle,type FrostOrder} from '../src/sim/Frostfall';
import {frostRoutes} from '../src/sim/FrostRoute';
import {Match} from '../src/sim/Match';
import {AIState} from '../src/sim/AI';
import {run,sane,seed,world} from './harness';

const original=Math.random;
let m:Match;
function deploy(order:FrostOrder={entry:frostHaven},team=0) {
  m?.disposeBattleObjects();
  const w=world('frostfall',FROSTFALL);
  seed(704);
  m=new Match(w.terrain,w.col,w.nav,
    {playerTeam:team,playerClass:'leader',training:false,battle:frostBattle(),frostfall:order},
    w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  m.update(.05);
}
beforeEach(()=>deploy());
afterEach(()=>{m.disposeBattleObjects();Math.random=original;});

test('Lantern Yard protects arrivals, restores supplies and prevents attacks from inside',()=>{
  const p=m.player,f=m.frostfall!;
  expect(m.squad).toHaveLength(1);
  expect(f.safe(p.pos)).toBe(true);
  expect(m.objectives).toHaveLength(0);
  expect(m.duration).toBe(Infinity);
  const ash=m.teams[1].find(s=>!s.zombie)!;
  m.damage(p,500,ash);
  m.damage(ash,500,p);
  expect([p.hp,ash.hp]).toEqual([100,100]);
  p.hp=62;p.slot.reserve=0;
  m.startBleed(p);
  run(m,4.2);
  expect(p.hp).toBe(100);
  expect(p.slot.reserve).toBeGreaterThan(0);
  expect(p.bleed).toBe(0);
  expect(m.withdraw(p)).toContain('extraction');
  expect(m.spawn(p,'hq')).toBe(false);
});

test('a squad can extract once and no time or ticket limit ends an expedition',()=>{
  deploy({entry:frostEntries[1],squad:true},1);
  expect(m.squad).toHaveLength(3);
  expect(m.squad.every(s=>s.state==='alive' && s.dist2(m.player)<20)).toBe(true);
  const wins:number[]=[];
  m.ev.on('matchEnd',v=>wins.push(v));
  m.time=10_000;m.tickets=[0,0];m.update(.05);
  expect(m.over).toBe(false);
  m.frostfall!.extract();m.update(.05);
  m.frostfall!.extract();m.update(.05);
  expect(wins).toEqual([1]);
});

test('death supersedes extraction on the same tick, with no squad takeover or respawn',()=>{
  deploy({entry:frostEntries[1],squad:true});
  const p=m.player;
  m.frostfall!.extract();
  m.damage(p,101,null);
  expect(p.state).toBe('dead');
  expect(p.respawnT).toBe(Infinity);
  m.update(.05);
  expect(m.over).toBe(true);
  expect(m.winner).toBe(1);
  expect(m.deployPlayer('hq')).toBe(false);
});

test('the Ashborn and the Hollow can target and hit one another, and recovery requires physical access',()=>{
  const f=m.frostfall!,ash=m.teams[1][0],walker=m.teams[1].find(s=>s.zombie==='husk')!;
  expect(f.foes(ash)).toContain(walker);
  expect(f.foes(walker)).toContain(ash);
  expect(f.foes(ash)).not.toContain(m.teams[1][1]);
  ash.pos.set(100,8,77);walker.pos.set(100,8,76);
  expect(f.scavenger(ash.pos)).toBe(ash);
  expect(f.scavenger({x:100,y:12,z:77})).toBeUndefined();
  f.sense(walker,()=>true);
  expect(walker.ai!.target).toBe(ash);
  f.pursue(walker,.05);
  expect(walker.windup).toBeGreaterThan(0);
  f.pursue(walker,1);
  expect(ash.hp).toBeLessThan(100);
  m.fireGun(ash,100,9.2,77,0,0,-1);
  expect(walker.hp).toBeLessThan(58);
  ash.hp=7;ash.ai!.idleT=ash.ai!.thinkT=0;
  m.update(.05);
  expect(ash.ai!.state).toBe(AIState.Retreat);
});

test('resuming a rooftop checkpoint preserves a casualty, a wounded patrol and beast identities',()=>{
  deploy({entry:{x:-75,y:12,z:75,yaw:.9},squad:true});
  const p=m.player,foe=m.teams[1][0],wounded=m.teams[1][1];
  expect(p.pos.y).toBeCloseTo(12);
  expect(p.yaw).toBeCloseTo(.9);
  p.slot.ammo=4;p.slot.reserve=29;p.bandages=0;
  m.damage(foe,500,p);m.damage(wounded,45,p);
  const f=m.frostfall!,[b,other]=f.wild.beasts;
  const awards:string[]=[];
  m.ev.on('frostHarvest',({id})=>awards.push(id));
  f.wild.hit(p,9999,b.uid*4+3);
  f.wild.hit(p,9999,b.uid*4+3);
  expect(awards).toEqual(['frost-'+b.uid]);
  expect(p.kills).toBe(2);
  f.wild.hit(p,10,other.uid*4+3);
  const resume=JSON.parse(JSON.stringify(f.snapshot()));
  deploy({entry:p.pos,squad:true,resume});
  expect([m.player.slot.ammo,m.player.slot.reserve,m.player.bandages]).toEqual([4,29,0]);
  expect(m.teams[1][0].state).toBe('dead');
  expect(m.teams[1][0].respawnT).toBeCloseTo(foe.respawnT-.05);
  expect(m.teams[1][1].hp).toBe(wounded.hp);
  expect(m.frostfall!.wild.beasts.some(q=>q.uid===b.uid)).toBe(false);
  expect(m.frostfall!.wild.beasts.find(q=>q.uid===other.uid)!.hp).toBe(other.hp);
  expect(sane(m)).toBe('');
});

test('a runner follows footsteps from a street up the bakery stairs to its roof',()=>{
  const p=m.player,runner=m.teams[1].find(s=>s.zombie==='runner')!;
  for(const s of m.soldiers)if(s!==p && s!==runner){m.kill(s);s.respawnT=Infinity;}
  for(const b of m.frostfall!.wild.beasts)b.hp=0;
  p.pos.set(-75,12,75);
  p.lastShotT=m.time;
  runner.pos.set(-75,8,90);
  run(m,16);
  expect(runner.pos.y).toBeCloseTo(12);
  expect(p.hp).toBeLessThan(100);
});

test('a noisy pickup changes local patrol goals and attracts the Hollow',()=>{
  const ex=frostExits[0],f=m.frostfall!,walker=m.teams[1].find(s=>s.zombie==='husk')!;
  walker.pos.set(100,8,60);
  expect(f.destination(walker)).not.toMatchObject({x:ex.x,z:ex.z});
  f.alert(ex.x,ex.z);
  expect(f.destination(walker)).toMatchObject({x:ex.x,z:ex.z});
  expect(f.destination(m.teams[0][1])).not.toMatchObject({x:ex.x,z:ex.z});
  m.time+=25;
  expect(f.destination(walker)).not.toMatchObject({x:ex.x,z:ex.z});
});

test('the convoy wakes a single runner even on repeated calls and a save reload',()=>{
  const ex=frostExits[0],f=m.frostfall!;
  m.player.pos.set(ex.x,ex.y,ex.z);
  f.alert(ex.x,ex.z);
  const runner=m.teams[1].find(s=>s.zombie==='runner' && s.zombieRise)!;
  expect(runner.spawnCount).toBe(1);
  m.kill(runner);
  f.alert(ex.x,ex.z);
  expect(runner.state).toBe('dead');
  deploy({entry:ex,resume:f.snapshot()});
  m.frostfall!.alert(ex.x,ex.z);
  expect(m.soldiers.find(s=>s.id===runner.id)!.state).toBe('dead');
});

test('both service routes are defended below street level',()=>{
  const subway=m.teams[1].filter(s=>s.state==='alive' && s.zombie && s.pos.y<6);
  expect(subway.filter(s=>s.pos.z>=-100)).toHaveLength(2);
  expect(subway.filter(s=>s.pos.z< -100)).toHaveLength(2);
  const p=m.player;
  p.pos.set(0,3,-1);
  run(m,5);
  expect(p.hp).toBeLessThan(100);
  deploy();
  m.player.pos.set(0,3,-197);
  run(m,5);
  expect(m.player.hp).toBeLessThan(100);
});

test('Bellflower House has two protected residents and warms and supplies arrivals',()=>{
  const p=m.player,f=m.frostfall!;
  const residents=m.teams[0].filter(s=>f.shelter(s.pos)===frostRefuge);
  expect(residents).toHaveLength(2);
  p.pos.set(frostRefuge.x,frostRefuge.y,frostRefuge.z);
  expect(f.shelter(p.pos)).toBe(frostRefuge);
  expect(f.wild.safe(p.pos)).toBe(true);
  expect(f.safe({x:frostRefuge.x,z:frostRefuge.z+frostRefuge.r+1})).toBe(false);
  p.hp=48;p.bandages=0;
  m.damage(p,300,m.teams[1][0]);
  m.damage(residents[0],300,m.teams[1][0]);
  expect([p.hp,residents[0].hp]).toEqual([48,100]);
  run(m,6);
  expect(p.hp).toBe(100);
  expect(p.bandages).toBeGreaterThan(0);
  expect(residents.every(s=>s.pos.y===8 && s.dist2(p)<=7**2 && s.gestureUntil>0)).toBe(true);
});

test('the North Gate leaves a clear approach for the squad',()=>{
  deploy({entry:frostEntries[2],squad:true});
  expect(m.spawnPoints(m.player.team)[0].name).toBe('North Gate');
  expect(m.squad.every(s=>s.pos.y===8 && s.dist2(m.player)<20)).toBe(true);
  expect(m.teams[1].every(s=>s.state==='dead'||s.dist2(m.player)>27**2)).toBe(true);
  expect(m.frostfall!.wild.beasts.some(b=>b.pos.z< -170)).toBe(true);
  run(m,3);
  expect(m.player.hp).toBe(100);
});

test('rival street gangs fight across crew lines and lookouts react only at street level',()=>{
  const f=m.frostfall!,p=m.player;
  const west=m.teams[1].filter(s=>s.name.includes('Cinder Row'));
  const east=m.teams[1].filter(s=>s.name.includes('Tin Masks'));
  expect(west).toHaveLength(3);
  expect(east).toHaveLength(3);
  expect(f.foes(west[0])).toContain(east[0]);
  expect(f.foes(east[0])).toContain(west[0]);
  expect(f.foes(west[0])).not.toContain(west[1]);
  expect(f.scavenger(west[0].pos)).toBe(west[0]);
  const lookout=west[2],start=lookout.pos.clone();
  const beacon=frostExits[1];
  f.alert(beacon.x,beacon.z);
  expect(f.destination(west[0])).not.toMatchObject({x:beacon.x,z:beacon.z});
  p.pos.set(-100,12,-200);
  run(m,.5);
  expect(lookout.crouch).toBe(true);
  expect(lookout.pos.distanceTo(start)).toBeCloseTo(0);
  p.pos.y=8;
  run(m,.5);
  expect(lookout.ai!.target===p||lookout.pos.x>start.x).toBe(true);
  const resume=f.snapshot();
  expect(resume.actors.filter(q=>q.watching)).toHaveLength(1);
  deploy({entry:frostHaven,resume});
  run(m,.5);
  expect(m.frostfall!.snapshot().actors.filter(q=>q.watching)).toHaveLength(1);
});

test('distant patrols still move on a budget and immediately resume nearby',()=>{
  const walker=m.teams[1].find(s=>s.zombie==='husk' && s.pos.z< -120 && s.pos.y<6)!;
  const moves=()=>{
    let n=0;
    const last=walker.pos.clone();
    for(let i=0;i<60;i++){
      m.update(1/60);
      if(walker.pos.distanceToSquared(last)>1e-8)n++;
      last.copy(walker.pos);
    }
    return n;
  };
  const far=moves();
  expect(far).toBeGreaterThan(2);
  expect(far).toBeLessThanOrEqual(9);
  m.player.pos.set(0,3,-175);
  expect(moves()).toBeGreaterThan(50);
});

test.each([0,1])('a pre-expansion save keeps original slots on team %i',team=>{
  deploy({entry:frostHaven,squad:true},team);
  const res=m.frostfall!.snapshot();
  res.actors.length=27;
  const first=team===0?7:0;
  res.actors[first].hp=32;
  res.actors[first+1].hp=0;
  res.actors[first+1].wait=49;
  res.actors[first+18].dormant=false;
  deploy({entry:frostHaven,squad:true,resume:res},team);
  const foes=m.enemiesOf(team);
  expect(foes[0].hp).toBe(32);
  expect(foes[1].respawnT).toBeCloseTo(48.95);
  expect(foes[18].spawnCount).toBe(1);
  expect(foes[19].spawnCount).toBe(0);
  expect(foes[20].state).toBe('alive');
  expect(m.squad.every(s=>s.state==='alive')).toBe(true);
});

test('Last Bell draws the local patrol and wakes a single sentry across reloads',()=>{
  const ex=frostExits[3],f=m.frostfall!;
  m.player.pos.set(ex.x,ex.y,ex.z);
  f.alert(ex.x,ex.z);
  const sentry=m.teams[1].find(s=>s.zombieRise>0)!;
  expect(sentry.zombie).toBe('runner');
  expect(sentry.dist2(m.player)).toBeLessThan(40**2);
  const near=m.teams[1].find(s=>s.zombie==='brute'&&s.pos.z< -150)!;
  expect(f.destination(near)).toMatchObject({x:ex.x,z:ex.z});
  m.kill(sentry);
  deploy({entry:ex,resume:JSON.parse(JSON.stringify(f.snapshot()))});
  expect(m.frostfall!.snapshot().alarm).toMatchObject({x:ex.x,z:ex.z});
  m.frostfall!.alert(ex.x,ex.z);
  expect(m.soldiers.find(s=>s.id===sentry.id)!.state).toBe('dead');
});

test('the squad follows a player down the ramp and back to the street directly overhead',()=>{
  deploy({entry:frostHaven,squad:true});
  for(const s of m.soldiers)if(!m.squad.includes(s)){m.kill(s);s.respawnT=Infinity;}
  for(const b of m.frostfall!.wild.beasts)b.hp=0;
  m.player.pos.set(0,3,21);
  run(m,30);
  for(const ally of m.squad.slice(1)){
    expect(ally.pos.y).toBeCloseTo(3);
    expect(ally.dist2(m.player)).toBeLessThan(7**2);
  }
  m.player.pos.y=8;
  run(m,56);
  for(const ally of m.squad.slice(1)){
    expect(ally.pos.y).toBeCloseTo(8);
    expect(ally.dist2(m.player)).toBeLessThan(8**2);
  }
});

test('the escort crosses from Hollow Station to the original Service Line by the North Gate ramps',()=>{
  deploy({entry:frostEntries[2],squad:true});
  for(const s of m.soldiers)if(!m.squad.includes(s)){m.kill(s);s.respawnT=Infinity;}
  for(const b of m.frostfall!.wild.beasts)b.hp=0;
  const p=m.player;
  for(const [z,seconds] of [[-150,28],[-47,42]]){
    p.pos.set(0,3,z);
    run(m,seconds);
    for(const mate of m.squad.slice(1)){
      expect(mate.pos.y).toBeCloseTo(3);
      expect(mate.dist2(p)).toBeLessThan(7**2);
    }
  }
});

test('a follower retargets a higher floor while already climbing the Aurora Institute',()=>{
  deploy({entry:{x:-25,y:8,z:-55},squad:true});
  const p=m.player,mate=m.squad[1];
  for(const s of m.soldiers)if(s!==p && s!==mate){m.kill(s);s.respawnT=Infinity;}
  for(const b of m.frostfall!.wild.beasts)b.hp=0;
  p.pos.set(-25,16,-75);
  run(m,4);
  expect(mate.ai?.journey?.stops.at(-1)?.level).toBe(2);
  p.pos.y=24;
  run(m,.2);
  expect(mate.ai?.journey?.stops.at(-1)?.level).toBe(4);
  run(m,40);
  expect(mate.pos.y).toBeCloseTo(24);
  expect(mate.dist2(p)).toBeLessThan(4**2);
});

if(process.env.FROSTFALL_SECONDS)test('measure unattended extraction pressure',()=>{
  for(const i of [0,1,3]){
    const ex=frostExits[i];
    const results=[];
    for(const elapsed of [0,10,30,60,90,150,240]){
      deploy();
      run(m,elapsed);
      m.player.pos.set(ex.x,ex.y,ex.z);
      m.frostfall!.alert(ex.x,ex.z);
      run(m,frostRoutes[i].delay);
      results.push(Math.ceil(m.player.hp));
    }
    console.log(ex.name,results);
  }
},90_000);

test('the city keeps fighting, repopulating and patrolling around an idle protected player',()=>{
  const f=m.frostfall!,before=m.soldiers.map(s=>s.pos.clone()),times:number[]=[];
  let rivalKills=0,gangKills=0,beastKills=0,attacks=0;
  m.ev.on('kill',({target,attacker})=>{
    if(attacker && attacker!==m.player && target.team===attacker.team && !!attacker.zombie!==!!target.zombie)rivalKills++;
    if(attacker && !attacker.zombie && !target.zombie && attacker.team===1 && target.team===1)gangKills++;
  });
  m.ev.on('frostCue',({cue})=>{if(cue==='fall')beastKills++;if(cue==='strike')attacks++;});
  const seconds=Number(process.env.FROSTFALL_SECONDS)||100;
  for(let i=0;i<seconds;i++){
    const t=performance.now();
    run(m,1);
    times.push((performance.now()-t)/20);
    expect(sane(m)).toBe('');
    expect(f.wild.beasts.length).toBeLessThanOrEqual(f.wild.limit);
  }
  const moved=m.soldiers.filter((s,i)=>s.pos.distanceTo(before[i])>8).length;
  const respawns=m.soldiers.reduce((sum,s)=>sum+Math.max(0,s.spawnCount-1),0);
  expect(m.over).toBe(false);
  expect(m.player.hp).toBe(100);
  expect(moved).toBeGreaterThan(5);
  expect(rivalKills).toBeGreaterThan(0);
  expect(respawns).toBeGreaterThan(0);
  expect(attacks).toBeGreaterThan(0);
  if(process.env.FROSTFALL_SECONDS)console.log({
    seconds,actors:m.soldiers.length,moved,respawns,rivalKills,gangKills,beastKills,attacks,navFails:m.ai.navFails,
    meanTickMs:times.reduce((x,y)=>x+y)/times.length,p95SecondTickMs:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],
  });
},90_000);
