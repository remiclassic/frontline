import { describe, expect, test } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match, type TraceResult } from '../src/sim/Match';
import { Vehicle } from '../src/sim/Vehicle';
import { WildDirector, type WildId, type WildOptions } from '../src/sim/WildDirector';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { ColliderWorld } from '../src/world/Colliders';
import { BRIDGE, HQ, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { match, seed, world } from './harness';

/** Level ground for precise strike and occlusion tests. Real terrain below. */
function arena(id:WildId='razorbug') {
  setActiveMap(MAPS.valley);
  seed(417);
  const ground=new Terrain();
  ground.heights.fill(4);
  const m=new Match(ground,new ColliderWorld(),new NavGrid(),{
    playerClass:'rifleman',playerTeam:0,training:false,
    battle:{...DEFAULT_BATTLE,mode:'tdm',teamSize:6,seed:103},
  },[]);
  const kills:number[]=[], cues:string[]=[];
  const migrating=['stormwing','nightstalker','frostfang'].includes(id);
  let phase=id==='stonemaw'||id==='worldbreaker'?3:migrating||id==='broodmother'?2:0;
  const d=new WildDirector(m,{difficulty:id==='burrower'||id==='spitter'?5:2,
    mode:id==='worldbreaker'?'titan':'resource',phase:()=>phase,dens:[{x:145,z:-150}],
    onKill:b=>kills.push(b.uid),onCue:(cue,b)=>cues.push(b.id+' '+cue)});
  const run=(seconds:number)=>{
    for(let i=0;i<Math.round(60*seconds);i++) {m.time+=1/60; d.update(1/60);}
  };
  if(phase) {run(migrating?3.6:.02);phase=0;}
  const b=d.beasts.find(q=>q.id===id)!;
  b.reset(b.uid,0,4,0,0);
  const p=m.player, rival=m.teams[1][0];
  p.pos.set(0,4,-1.55);
  p.state='alive';
  return {m,d,b,p,rival,kills,cues,run,advance:(n:number)=>{phase=n;run(.02);}};
}

describe('Wild Frontiers · independent creatures',()=>{
  test('a pack member telegraphs, bites either faction once, and cannot reach a retreating target',()=>{
    const {d,b,p,rival,run,cues}=arena();
    rival.state='alive';
    rival.pos.set(.5,4,-1.2);
    run(.2);
    expect(b.prey).toBe(rival);
    expect(b.state).toBe('windup');
    expect(p.hp+rival.hp).toBe(200);
    run(.76);
    expect(b.state).toBe('recover');
    expect(p.hp).toBe(87);
    expect(rival.hp).toBe(87);
    expect(cues).toContain('razorbug roar');
    p.pos.set(HQ[0].x,4,HQ[0].z);
    rival.pos.set(HQ[1].x,4,HQ[1].z);
    d.disturb(p.pos.x,p.pos.z);
    run(3);
    expect(b.prey).toBeNull();
    expect(p.hp+rival.hp).toBe(174);
  });

  test('the closest body occludes the next, plates stagger, and late hits cannot duplicate a drop',()=>{
    const {d,b,p,kills,cues,run}=arena('ironclaw');
    p.pos.z=-8;
    const bug=d.beasts.find(q=>q.id==='razorbug')!;
    bug.pos.set(0,4,-4);
    const r={t:1,type:'world'} as TraceResult;
    d.trace(r,0,5.4,-8,0,0,1);
    expect(r.type).toBe('world');
    r.t=30;
    d.trace(r,0,4.52,-8,0,0,1);
    expect(Math.floor(r.part/4)).toBe(bug.uid);
    r.t=30;
    d.trace(r,0,5.4,-8,0,0,1);
    expect(r.part).toBe(4*b.uid);
    expect(d.plated(r.part)).toBe(true);
    d.hit(p,130,r.part);
    expect(cues).toContain('ironclaw break');
    expect(b.state).toBe('stagger');
    expect(d.plated(r.part)).toBe(false);
    const health=b.hp;
    d.hit(p,10,r.part);
    expect(health-b.hp).toBeCloseTo(16.5);
    d.blast(p,0,5,0,8,22,r.part);
    expect(health-b.hp).toBeCloseTo(16.5);
    expect(bug.hp).toBeLessThan(bug.maxHp);
    d.hit(p,5000,r.part);
    d.hit(p,5000,r.part);
    expect(b.state).toBe('fallen');
    run(1.1);
    expect(d.beasts).not.toContain(b);
    d.hit(p,5000,r.part);
    expect(kills).toEqual([b.uid]);
  });

  test('a telegraphed charge clears breakable scenery, dents a transport, and stops at a solid wall',()=>{
    const {m,p,b,run}=arena('thornback');
    p.pos.z=-19;
    const tree=m.dyn.section(m.col,'pine',0,4,-7,0,.6,6,.6,0x775544);
    const truck=new Vehicle(42,{team:1,type:'truck',x:0,z:-12,yaw:0});
    truck.pos.set(0,4,-12);
    m.vehicles.push(truck);
    m.col.addBox(0,-16,7,.8,0,4,12);
    run(.24);
    expect(b.attack).toBe('charge');
    expect(b.state).toBe('windup');
    run(3.25);
    expect(tree.stage).toBe(3);
    expect(truck.hp).toBeLessThan(truck.spec.hp);
    expect(p.hp).toBe(100);
    expect(b.pos.z).toBeGreaterThan(-16);
    expect(b.state).toBe('stagger');
  });

  test('a charge clips the end of a gate once, even across several collision substeps',()=>{
    const {m,p,b,run}=arena('thornback');
    p.pos.z=-23;
    const gate=m.dyn.section(m.col,'gate',8,4,-9,0,14,6,.6,0x775544);
    gate.nav=m.nav.addDynamic(gate.x,gate.z,gate.w/2,gate.d/2,0);
    const upper=m.dyn.section(m.col,'parapet',0,14,-8,0,4,1,.5,0x775544);
    run(3);
    expect(gate.stage).toBe(1);
    expect(gate.col).not.toBeNull();
    expect(m.nav.isBlocked(gate.x,gate.z)).toBe(true);
    expect(upper.stage).toBe(0);
    expect(b.state).toBe('stagger');
    expect(p.hp).toBe(100);
  });

  test.each([true,false])('a titan breach synchronizes decks, obstacles and routes with destruction %s',destruction=>{
    const {m,p,run}=arena('stonemaw');
    m.battle.destruction=destruction;
    m.battle.hazards=false;
    p.pos.z=-5;
    const gate=m.dyn.section(m.col,'gate',0,4,6,0,8,6,1,0x775544);
    gate.nav=m.nav.addDynamic(gate.x,gate.z,4,.5,0);
    const deck={gate,x:0,y:4,z:10,yaw:0,down:false};
    m.dyn.bridges.push(deck);
    m.dyn.setStage(m.col,gate,1);
    const span=m.dyn.section(m.col,'span',-8,3.6,0,0,6,.4,5,0x775544);
    m.dyn.setStage(m.col,span,2);
    m.dyn.addPane(3,5,1,0,2,1);
    m.dyn.addDoor(m.col,2,4,2,0,1.5,2.5,false);
    m.dyn.addBreakable(m.col,'fence',0,4,4,0,3,0x775544);
    m.placeSandbag(p,6,0,0);
    expect(m.nav.isBlocked(6,0)).toBe(true);
    expect(m.nav.isBlocked(-8,0)).toBe(false);
    run(2.5);
    expect(gate.stage).toBe(destruction?3:1);
    expect(deck.down).toBe(destruction);
    expect(m.nav.isBlocked(0,6)).toBe(!destruction);
    expect(span.stage).toBe(destruction?3:2);
    expect(span.rails).toHaveLength(destruction?0:2);
    expect(m.nav.isBlocked(-8,0)).toBe(destruction);
    expect(m.dyn.panes[0].broken).toBe(destruction);
    expect(m.dyn.doors[0].open).toBe(destruction);
    expect(m.dyn.breakables[0].alive).toBe(!destruction);
    expect(m.sandbags.length).toBe(destruction?0:1);
    expect(m.nav.isBlocked(6,0)).toBe(!destruction);
    while(m.nav.pending) m.nav.flush(m.col,()=>4);
    expect(m.nav.vehicleBlocked(6,0)).toBe(!destruction);
  });

  test('only a driven moving transport can clear a pack, with hull damage against giants',()=>{
    const {m,p,b,d,kills,run}=arena();
    const v=new Vehicle(92,{team:0,type:'rover',x:0,z:3,yaw:0});
    v.pos.y=4;
    v.seats[0]=p;
    p.vehicle=v;
    p.pos.copy(v.pos);
    v.speed=12;
    m.vehicles.push(v);
    run(.3);
    expect(b.hp).toBe(b.maxHp);
    for(let i=0;i<3;i++) {
      v.pos.z-=.2;
      p.pos.copy(v.pos);
      run(1/60);
    }
    expect(kills).toEqual([b.uid]);
    const heavy=d.beasts.find(q=>q.id==='thornback')!;
    heavy.reset(heavy.uid,0,4,-2.1,Math.PI);
    v.pos.z-=.2;
    run(1/60);
    expect(v.hp).toBeLessThan(v.spec.hp);
    expect(heavy.hp).toBeLessThan(heavy.maxHp);
    expect(v.speed).toBeLessThan(3);
    const hp=heavy.hp;
    run(.2);
    expect(heavy.hp).toBe(hp);
  });

  test('a titan can break an unfinished field wall and destroy a damaged outpost',()=>{
    const {m,p,run}=arena('stonemaw');
    const f={id:201,team:0,x:5,y:4,z:0,yaw:0,hp:140,capT:0,cols:[],supplies:250,ammo:10};
    m.fobs.push(f);
    expect(m.placeStructure(p,'wall',-5,0,0)).toBe('');
    expect(m.nav.isBlocked(-5,0)).toBe(true);
    run(2.6);
    expect(m.fobs).toHaveLength(0);
    expect(m.built).toHaveLength(0);
    expect(m.nav.isBlocked(-5,0)).toBe(false);
  });

  test('a swarm can use the Valley bridge and loses its footing if the span collapses',()=>{
    const w=world('valley');
    const m=match(w,{teamSize:6,vehicles:false,seed:932});
    try {
      const d=new WildDirector(m,{phase:()=>0,difficulty:2,dens:[{x:85,z:-100}],onKill:()=>{}});
      const span=m.dyn.sections.find(q=>q.kind==='span')!;
      const b=d.beasts.find(q=>q.id==='razorbug')!;
      const {x,y,z}=BRIDGE;
      b.reset(b.uid,x-7,y,z,-Math.PI/2);
      const run=(ticks:number)=>{for(let i=0;i<ticks;i++) { m.time+=.05; d.update(.05); }};
      m.player.state='alive';
      m.player.pos.set(x+8,y,z);
      run(19);
      expect(b.pos.x).toBeGreaterThan(x-3);
      expect(b.pos.y).toBeCloseTo(y);
      m.damageSection(span,3);
      run(6);
      expect(b.pos.y).toBeLessThan(y-1);
      run(37);
      expect(b.pos.x).toBeLessThan(x-4.9);
      expect(b.pos.y).toBeCloseTo(y);
    } finally {m.disposeBattleObjects();}
  });

  test('the titan enters once, casts two quakes at low health, and airborne targets evade the rings',()=>{
    const {p,b,d,rival,kills,cues,run,advance}=arena('stonemaw');
    p.pos.z=-12;
    rival.state='alive';
    rival.pos.set(.5,4,-12);
    p.airborne=true;
    d.hit(p,b.maxHp*.7,b.uid*4+3);
    run(7.4);
    expect(b.phase).toBe(3);
    expect(cues.filter(c=>c==='stonemaw strike')).toHaveLength(2);
    expect(p.hp).toBe(100);
    expect(rival.hp).toBe(30);
    d.hit(p,9999,b.uid*4+3);
    advance(4);
    run(2);
    expect(kills).toEqual([b.uid]);
    expect(d.beasts.some(q=>q.id==='stonemaw')).toBe(false);
  });

  test('a Burrower travels under cover, then exposes itself before erupting',()=>{
    const {d,b,p,run}=arena('burrower');
    p.pos.z=-12;
    run(.66);
    expect(b.buried).toBe(true);
    expect(b.pos.z).toBeLessThan(-2);
    const ray={t:20,type:'none'} as TraceResult;
    d.trace(ray,0,b.pos.y+.73,-12,0,0,1);
    expect(ray.type).toBe('none');
    run(1.7);
    expect(b.buried).toBe(false);
    expect(b.pos.y).toBeCloseTo(4);
    expect(p.hp).toBe(100);
    run(.7);
    expect(p.hp).toBe(71);
  });

  test('Spitter spray travels through its narrow cone, misses the flank and cannot stack',()=>{
    const {p,rival,b,run}=arena('spitter');
    p.pos.z=-19;
    rival.state='alive';
    rival.pos.set(10,4,-18);
    run(2);
    expect(b.attack).toBe('frost');
    expect(p.hp).toBe(100);
    run(.9);
    expect(p.hp).toBe(75);
    expect(p.taggedFor).toBeGreaterThan(0);
    expect(rival.hp).toBe(100);
  });

  test('a Stormwing commits to its marker, dives and returns to flight',()=>{
    const {p,b,run}=arena('stormwing');
    p.pos.z=-20;
    run(.55);
    expect(b.pos.y).toBeGreaterThan(10);
    expect(b.target.z).toBe(-20);
    p.pos.x=14;
    run(2.06);
    expect(b.pos.z).toBeCloseTo(-20);
    expect(b.pos.y).toBeCloseTo(4,1);
    expect(p.hp).toBe(100);
    run(1.6);
    expect(b.pos.y).toBeGreaterThan(10);
  });

  test('the queen calls reinforcements after the strike, outside surprise-hit range',()=>{
    const {p,d,b,run}=arena('broodmother');
    p.pos.z=-14;
    const initial=d.beasts.length;
    run(1.25);
    expect(b.attack).toBe('quake');
    expect(d.beasts.length).toBe(initial);
    run(.81);
    expect(d.beasts.length).toBeGreaterThan(initial);
    for(const bug of d.beasts.slice(initial)) expect(p.dist2(bug)).toBeGreaterThan(23**2);
  });

  test('a stalking pair of leaps re-aims only after the first impact',()=>{
    const {p,b,run,cues}=arena('nightstalker');
    p.pos.z=-14;
    run(.5);
    expect(b.attack).toBe('pounce');
    p.pos.x=10;
    run(1.72);
    expect(b.target.x).toBe(10);
    expect(p.hp).toBe(100);
    run(1.97);
    expect(cues.filter(c=>c==='nightstalker strike')).toHaveLength(2);
    expect(p.hp).toBe(54);
  });

  test('Worldbreaker chains exactly three shockwaves before a recovery',()=>{
    const {p,b,run,cues}=arena('worldbreaker');
    p.pos.z=-15;
    p.airborne=true;
    run(10.35);
    expect(b.state).toBe('recover');
    expect(cues.filter(c=>c==='worldbreaker strike')).toHaveLength(3);
    expect(p.hp).toBe(100);
  });

  test('Tidebreaker stays in the sea and strikes a boat without double-damaging its crew',()=>{
    const w=world('coast');
    const m=match(w,{teamSize:6,vehicles:false,seed:932});
    try {
      const d=new WildDirector(m,{mode:'leviathan',phase:()=>0,difficulty:2,dens:[{x:85,z:-100}],onKill:()=>{}});
      m.time+=.05;
      d.update(.05);
      const b=d.beasts.find(q=>q.id==='tidebreaker')!;
      expect(b).toBeDefined();
      b.yaw=Math.PI;
      const boat=new Vehicle(81,{team:0,type:'boat',x:b.pos.x,z:b.pos.z+12,yaw:0});
      boat.pos.set(b.pos.x,-.22,b.pos.z+12);
      m.vehicles.push(boat);
      m.player.vehicle=boat;
      m.player.state='alive';
      m.player.pos.copy(boat.pos);
      for(let i=0;i<90;i++) {m.time+=.05;d.update(.05);}
      expect(boat.hp).toBeLessThan(boat.spec.hp);
      expect(m.player.hp).toBe(100);
      expect(w.terrain.heightAt(b.pos.x,b.pos.z)).toBeLessThan(0);
    } finally {m.disposeBattleObjects();}
  });

  test('both armies can engage wildlife but a medic keeps their patient',()=>{
    setActiveMap(MAPS.valley);
    const terrain=new Terrain();
    terrain.heights.fill(4);
    const m=new Match(terrain,new ColliderWorld(),new NavGrid(),{
      playerClass:'rifleman',playerTeam:0,training:false,
      battle:{...frontierBattle(defaultFrontier),seed:511},frontier:defaultFrontier,
    },[]);
    try {
      const d=m.frontier!.wild;
      const bugs=d.beasts.filter(b=>b.id==='razorbug');
      for(const team of [0,1]) {
        const s=m.teams[team].find(q=>q.ai && q.cls==='medic')!;
        s.state='alive';
        s.pos.set(14*team,4,7);
        s.yaw=0;
        const b=bugs[team];
        b.reset(b.uid,14*team,4,0,0);
        s.ai!.reviveTarget=m.player;
        expect(d.assist(s)).toBe(false);
        s.ai!.reviveTarget=null;
        expect(d.assist(s)).toBe(true);
        expect(b.hp).toBeLessThan(b.maxHp);
      }
    } finally {m.disposeBattleObjects();}
  });

  test('an idle mounted crew can engage a visible beast without taking over a player or firing through cover',()=>{
    setActiveMap(MAPS.valley);
    const terrain=new Terrain();
    terrain.heights.fill(4);
    const m=new Match(terrain,new ColliderWorld(),new NavGrid(),{
      playerClass:'rifleman',playerTeam:0,training:false,
      battle:{...frontierBattle(defaultFrontier),seed:511},frontier:defaultFrontier,
    },[]);
    try {
      const d=m.frontier!.wild, p=m.player;
      const v=new Vehicle(118,{team:0,type:'apc',x:0,z:33,yaw:0});
      v.pos.y=4;
      const b=d.beasts.find(q=>q.id==='thornback')!;
      b.reset(b.uid,0,4,0,Math.PI);
      m.vehicles.push(v);
      p.pos.copy(v.pos);
      p.vehicle=v;
      p.state='alive';
      v.seats[0]=p;
      d.update(.05);
      expect(v.ammo).toBe(v.spec.ammo);
      const gunner=m.teams[0].find(q=>q.ai)!;
      v.seats[1]=gunner;
      gunner.pos.copy(v.pos);
      gunner.vehicle=v;
      gunner.state='alive';
      const wall=m.col.addBox(0,18,7,.8,0,4,12);
      d.update(.05);
      expect(v.ammo).toBe(v.spec.ammo);
      m.col.remove(wall);
      m.time+=.5;
      d.update(.05);
      expect(v.ammo).toBe(v.spec.ammo-1);
      expect(b.hp).toBeLessThan(b.maxHp);
    } finally {m.disposeBattleObjects();}
  });

  test('hold waves reach both castle depots and heed the evacuation order',()=>{
    const order={...defaultFrontier,mode:'hold' as const,map:'oakheart'};
    const w=world(order.map);
    seed(105);
    const m=new Match(w.terrain,w.col,w.nav,{
      playerClass:'rifleman',playerTeam:0,training:false,
      battle:{...frontierBattle(order),seed:105},frontier:order,
    },[],w.builder.dyn);
    try {
      const f=m.frontier!,d=f.wild;
      const pads=f.exits.filter(e=>e.kind==='airship');
      expect(pads).toHaveLength(2);
      for(let i=0;i<500;i++) {m.time+=.05;d.update(.05);}
      for(const pad of pads) {
        const party=d.beasts.filter(b=>b.raiding && b.den.x===pad.pos.x && b.den.z===pad.pos.z);
        expect(party.length).toBeGreaterThan(1);
        expect(party.some(b=>b.pos.distanceTo(pad.pos)<pad.radius)).toBe(true);
      }
      f.phase=4;
      m.time+=.05;
      d.update(.05);
      expect(d.beasts.some(b=>b.raiding)).toBe(false);
    } finally {m.disposeBattleObjects();}
  });

  test('cleared nest sites cannot replenish an infestation',()=>{
    const order={...defaultFrontier,mode:'infestation' as const};
    const w=world(order.map);
    seed(19);
    const m=new Match(w.terrain,w.col,w.nav,{
      playerClass:'rifleman',playerTeam:0,training:false,
      battle:{...frontierBattle(order),seed:19},frontier:order,
    },[],w.builder.dyn);
    try {
      const f=m.frontier!,d=f.wild;
      const nests=f.sites.filter(q=>q.kind==='nest');
      for(const nest of nests) nest.count=0;
      const open=nests.at(-1)!;
      open.count=1;
      const before=d.beasts.length;
      for(let i=0;i<225;i++) {m.time+=.05;d.update(.05);}
      const young=d.beasts.slice(before);
      expect(young.length).toBeGreaterThan(3);
      expect(young.every(b=>b.den.x===open.pos.x && b.den.z===open.pos.z)).toBe(true);
      open.count=0;
      d.hatch(young.find(b=>b.id==='broodmother')!);
      for(let i=0;i<780;i++) {m.time+=.05;d.update(.05);}
      expect(d.beasts.length).toBe(before+young.length);
    } finally {m.disposeBattleObjects();}
  });
});

describe('Wild Frontiers · Green Valley swarms',()=>{
  test.each([50,100,200,300,500] as const)('keeps a %i actor budget in bounds under migration',population=>{
    const w=world('valley');
    seed(18);
    const m=match(w,{teamSize:50,vehicles:false,seed:1711});
    try {
      const dens=[{x:-110,z:50},{x:110,z:-50},{x:-80,z:-80},{x:80,z:80}];
      let phase=2;
      const opts:WildOptions={population,difficulty:5,dens,onKill:()=>{},phase:()=>phase};
      const d=new WildDirector(m,opts);
      expect(m.soldiers).toHaveLength(100);
      expect(d.beasts.length).toBeGreaterThanOrEqual(population-4);
      for(const s of m.soldiers) {
        s.state='alive';
        const den=dens[s.id%4],x=den.x+s.id%13,z=den.z+s.id%17;
        s.pos.set(x,w.terrain.heightAt(x,z),z);
      }
      for(let i=0;i<180;i++) {
        if(i===80)phase=3;
        if(i===140)phase=4;
        m.time+=.05;
        d.update(.05);
      }
      expect(d.beasts.length).toBe(population);
      expect(d.beasts.some(b=>b.id==='stonemaw')).toBe(true);
      expect(d.beasts.some(b=>b.id==='frostfang')).toBe(true);
      expect(m.teams.every(team=>team.some(s=>s.hp<100))).toBe(true);
      expect(new Set(d.beasts.map(b=>b.uid)).size).toBe(d.beasts.length);
      for(const b of d.beasts) {
        expect(Math.max(Math.abs(b.pos.x),Math.abs(b.pos.z))).toBeLessThan(w.nav.half);
        expect(b.pos.y).toBeGreaterThan(b.id==='burrower'?-1.45:0);
      }
    } finally {m.disposeBattleObjects();}
  });
});
