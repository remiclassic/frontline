import { afterEach,expect,test } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import type { Animal } from '../src/sim/Valley';
import { BIG_VALLEY } from '../src/world/BigValley';
import { world } from './harness';

let match:Match;
afterEach(()=>match?.disposeBattleObjects());

function launch(){
  const w=world(BIG_VALLEY.id,BIG_VALLEY);
  const m=match=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  m.deployPlayer('hq');
  return m;
}

function setup(){
  const m=launch();
  const v=m.hunt!.valley!,p=m.player,mini=v.herd.find(a=>!a.cave&&!a.leader&&!a.pack)!;
  // Isolate the animals' decisions. Squad firing and movement are exercised separately.
  const allies=m.soldiers.filter(s=>s.ai);
  for(const s of allies)s.pos.copy(p.pos).setX(p.pos.x-12);
  const tick=(n:number)=>{
    for(let i=0;i<n;i++){m.time+=.05;v.update(.05);}
  };
  return {m,v,p,allies,mini,tick};
}

test('all three patrols keep their spacing through the first minute in the actual valley',()=>{
  const m=launch(),v=m.hunt!.valley!;
  const groups=v.leaders.map(lead=>[lead,...v.herd.filter(a=>a.pack===lead)]);
  const starts=groups[0].map(a=>a.pos.clone());
  const grazers=v.herd.filter(a=>!a.leader&&!a.pack&&!a.cave&&m.player.dist2(a)<85**2);
  let closest=Infinity,walking=0,rooting=0;
  for(let frame=0;frame<1200;frame++){
    m.update(.05);
    for(const pack of groups)for(const a of pack)for(const b of pack)if(a.id<b.id){
      closest=Math.min(closest,Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z));
    }
    for(const a of grazers)if(a.phase==='graze'){
      if(a.speed)walking++;
      else rooting++;
    }
  }
  // The first patrol used to pile up against the field fence after 28 m.
  const travel=groups[0].map((a,i)=>a.pos.distanceTo(starts[i]));
  expect(closest).toBeGreaterThan(1.5);
  expect(walking).toBeGreaterThan(0);
  expect(rooting).toBeGreaterThan(walking);
  expect(Math.min(...travel)).toBeGreaterThan(40);
  expect(m.player.hp).toBe(100);
  expect(v.herd.some(a=>a.alert||a.panicked)).toBe(false);
});

test('grazers, outriders and leaders notice hunters farther out and keep following beyond first contact',()=>{
  const {v,p,allies,mini,tick}=setup(),leader=v.leaders[0];
  const outrider=v.herd.find(a=>a.pack===v.leaders[1])!;
  const animals=[mini,outrider,leader];
  expect(animals.map(a=>a.hp)).toEqual([84,84,920]);
  for(const [i,a] of animals.entries())a.pos.copy(p.pos).z+=[33,49,57][i];
  tick(1);
  expect(animals.every(a=>a.alert&&a.target===p)).toBe(true);
  for(const s of [p,...allies])s.pos.z-=12;
  tick(1);
  expect(animals.every(a=>a.alert&&a.target===p)).toBe(true);
});

test('a committed lunge can be sidestepped, and a second hunter can draw the next one',()=>{
  const {m,p,mini,allies,tick}=setup();
  const impacts:Animal[]=[];
  m.ev.on('herdImpact',({animal})=>impacts.push(animal));
  mini.pos.copy(p.pos).z+=3;
  tick(1);
  expect(mini.phase).toBe('windup');
  expect(mini.target).toBe(p);
  const yaw=mini.yaw;
  p.pos.x+=4;
  tick(15);
  expect(mini.yaw).toBe(yaw);
  tick(9);
  expect(mini.phase).toBe('recover');
  expect(p.hp).toBe(100);
  const mate=allies[0];
  mate.pos.copy(mini.pos).z-=2;
  mate.knockdownT=.45;
  tick(22);
  expect(mate.knockdownT).toBe(0);
  expect(mini.target).toBe(mate);
  expect(mini.phase).toBe('windup');
  tick(22);
  expect(mate.hp).toBe(93);
  expect(impacts).toEqual([mini]);
  expect(mate.impactAt).toBeGreaterThan(0);
  expect(mate.impactZ).toBeLessThan(0);
  expect(mini.phase).toBe('recover');
  expect(p.hp).toBe(100);
});

test('a grazing mini can be hit broadside on its lowered head and stops blocking shots on death',()=>{
  const {m,p,v,mini}=setup();
  mini.pos.copy(p.pos).z+=3;
  mini.yaw=0;
  const q=mini.pos;
  const ray=()=>m.trace(p.team,q.x+3,q.y+.6,q.z-.95,-1,0,0,5,null);
  expect(ray().part).toBe(-2-mini.id);
  v.hit(p,mini.hp,ray().part);
  expect(mini.phase).toBe('fallen');
  expect(ray().part).not.toBe(-2-mini.id);
});

test('killing a leader cancels the pack attack, preserves an untargetable death pose and pays once',()=>{
  const {m,v,p,tick}=setup();
  const leader=v.leaders[0],pack=v.herd.filter(a=>a.pack===leader);
  const deaths:Animal[]=[];
  m.ev.on('herdDown',(a:Animal)=>deaths.push(a));
  // The outrider lunges while the leader prepares a throw from behind it.
  leader.ready=m.time+21;
  leader.pos.copy(p.pos).z+=11;
  pack[0].pos.copy(p.pos).z+=3;
  tick(1);
  expect(leader.phase).toBe('scoop');
  expect(v.clods[0].source).toBe(leader);
  expect(pack[0].phase).toBe('windup');
  const credits=m.shop.credits;
  const id=-2-leader.id;
  v.hit(p,30,id);
  expect(leader.hurtAt).toBe(m.time);
  v.hit(p,500,id);
  v.hit(p,500,id);
  v.hit(p,500,id);
  expect(deaths).toEqual([leader]);
  expect(leader.phase).toBe('fallen');
  expect(leader.diedAt).toBe(m.time);
  expect(m.shop.credits-credits).toBe(75);
  const q=leader.pos;
  expect(m.trace(p.team,q.x,q.y+1.55,q.z+2,0,0,-1,5,null).part).not.toBe(id);
  tick(20);
  expect(v.clods).toHaveLength(0);
  expect(leader.progress).toBeCloseTo(.25);
  expect(pack.every(a=>a.phase==='flee'&&!a.alert)).toBe(true);
  expect(p.hp).toBe(100);
  m.hunt!.hit(p,1,-1);
  tick(100);
  expect(pack.every(a=>a.phase==='graze'&&!a.alert)).toBe(true);
  v.hit(p,1,-2-pack[0].id);
  tick(1);
  expect(pack[0].alert).toBe(true);
  expect(pack.slice(1).every(a=>!a.alert)).toBe(true);
});

test('a leader backs off behind its pack, then switches to a rush when the last outrider falls',()=>{
  const {v,p,tick}=setup(),leader=v.leaders[0];
  const pack=v.herd.filter(a=>a.pack===leader);
  leader.pos.copy(p.pos).z+=5;
  pack[0].pos.copy(p.pos).z+=2;
  tick(1);
  expect(leader.phase).toBe('chase');
  expect(leader.pos.z).toBeGreaterThan(p.pos.z+5);
  for(const a of pack)v.hit(p,a.hp,-2-a.id);
  tick(16); // allow the outrider's reservation on the next attack to expire
  expect(leader.phase).toBe('windup');
  expect(v.clods).toHaveLength(0);
});

test('the dirt throw commits to the ground, arcs up, and can hit another hunter after a dodge',()=>{
  const {m,v,p,tick,allies}=setup(),leader=v.leaders[0];
  p.pos.z-=4;
  leader.pos.copy(p.pos).z+=11;
  const hits:number[]=[];
  m.ev.on('dirtHit',({target})=>hits.push(target.id));
  v.toss(leader,p);
  const clod=v.clods[0],mark=p.pos.clone();
  tick(10);
  expect(leader.phase).toBe('scoop');
  expect(clod.phase).toBe('windup');
  p.pos.x+=5;
  tick(15);
  expect(clod.phase).toBe('air');
  expect(clod.pos.y).toBeGreaterThan(clod.start.y);
  expect(clod.target.x).toBe(mark.x);
  allies[0].pos.copy(mark);
  tick(15);
  expect(hits).toEqual([allies[0].id]);
  expect(allies[0].hp).toBeLessThan(100);
  expect(p.hp).toBe(100);
  expect(v.clods).toHaveLength(0);
});

test('Thornback cannot fling dirt through a solid wall or splash hunters behind it',()=>{
  const {m,v,p,tick}=setup(),boss=m.hunt!;
  const {x,y,z}=p.pos;
  const wall=m.col.addBox(x,z+3,3,.2,0,y-1,y+18);
  try{
    const impacts:number[]=[];
    m.ev.on('dirtImpact',clod=>impacts.push(clod.pos.z));
    boss.pos.copy(p.pos).z+=8;
    v.toss(boss,p);
    tick(51);
    expect(impacts).toHaveLength(1);
    expect(impacts[0]).toBeGreaterThan(z+3);
    expect(impacts[0]).toBeLessThan(z+4.6);
    expect(p.hp).toBe(100);
    expect(v.clods).toHaveLength(0);
  }finally{m.col.remove(wall);}
});

test('a distant cave gives one alarm and sends a staggered wave with a four-defender cap',()=>{
  const {m,v,p,tick}=setup(),cave=v.caves[0];
  const alarms:number[]=[],hatches:number[]=[];
  m.ev.on('herdPanic',a=>{if(a===cave)alarms.push(m.time);});
  m.ev.on('herdEmerge',a=>{if(a.home===cave)hatches.push(m.time);});
  p.pos.copy(cave.pos).z+=91;
  tick(1);
  expect(cave.panicked).toBe(false);
  p.pos.z-=6;
  tick(1);
  expect(cave.wave).toBe(4);
  expect(cave.phase).toBe('windup');
  tick(25);
  expect(hatches).toHaveLength(0);
  tick(140);
  expect(hatches).toHaveLength(4);
  expect(hatches[0]-alarms[0]).toBeGreaterThanOrEqual(1.49);
  for(let i=1;i<4;i++)expect(hatches[i]-hatches[i-1]).toBeGreaterThan(1);
  expect(cave.wave).toBe(0);
  p.pos.z+=10;
  tick(1);
  p.pos.z-=10;
  tick(360);
  expect(alarms).toHaveLength(1);
  expect(hatches).toHaveLength(4);
});

test('a den warns before emergence, sealing it interrupts the next wave, and the herd scatters after boss defeat',()=>{
  const {m,v,p,mini,tick}=setup();
  const cave=v.caves[0];
  for(const side of [-1,1]){
    const q=cave.pos;
    const mouth=m.trace(p.team,q.x,q.y+1.37,q.z+side*5,0,0,-side,2,null);
    expect(mouth.part).toBe(-2-cave.id);
  }
  p.pos.copy(cave.pos).z+=8;
  cave.ready=0;
  tick(1);
  expect(cave.phase).toBe('windup');
  tick(22);
  expect(v.herd.some(a=>a.home===cave)).toBe(false);
  tick(10);
  const child=v.herd.find(a=>a.home===cave)!;
  expect(child.phase).toBe('emerge');
  tick(16);
  expect(child.alert).toBe(true);
  cave.ready=0;
  tick(1);
  expect(cave.phase).toBe('windup');
  v.hit(p,200,-2-cave.id);
  expect(cave.wave).toBe(0);
  const refill=m.hunt!.supply;
  expect(Math.hypot(refill.x-p.pos.x,refill.z-p.pos.z)).toBeCloseTo(3);
  expect(m.ammoBoxes).toContain(refill);
  tick(36);
  expect(child.phase).toBe('flee');
  expect(v.herd.filter(a=>a.home===cave)).toHaveLength(1);
  m.hunt!.hp=0;
  tick(1);
  expect(mini.phase).toBe('flee');
  expect(v.herd.every(a=>!a.hp||a.cave||!a.alert)).toBe(true);
});
