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
  // A leader returning from patrol should attack immediately, not wait for the next route.
  leader.ready=m.time+21;
  leader.pos.copy(p.pos).z+=5;
  pack[0].pos.copy(p.pos).x+=3;
  tick(1);
  expect(leader.phase).toBe('windup');
  expect(pack[0].phase).not.toBe('windup');
  const credits=m.shop.credits;
  const id=-2-leader.id;
  v.hit(p,30,id);
  expect(leader.hurtAt).toBe(m.time);
  v.hit(p,500,id);
  v.hit(p,500,id);
  expect(deaths).toEqual([leader]);
  expect(leader.phase).toBe('fallen');
  expect(leader.diedAt).toBe(m.time);
  expect(m.shop.credits-credits).toBe(75);
  const q=leader.pos;
  expect(m.trace(p.team,q.x,q.y+1.55,q.z+2,0,0,-1,5,null).part).not.toBe(id);
  tick(20);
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
