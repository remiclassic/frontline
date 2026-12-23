// @ts-nocheck -- dynamic diagnostics against two JS rig revisions
// Explicit opt-in. Writes reproducible reports, so keep out of routine test runs.
import {it,expect} from 'vitest';
import {writeFileSync} from 'node:fs';
import {Duel} from '../src/dev/IronwildDuel';
import {ShieldReplay,swordDrills} from '../src/dev/IronwildShieldReplay';
import {motionClips} from '../src/render/creatures/LibraryPose';
import {FIGURE} from '../src/render/creatures/Figure';
import {runs} from '../src/render/creatures/runData';
import {meleeTracks} from '../src/render/meleeTracks';
import {moves} from '../src/render/viewmodel/WeaponMoves';
import kay from '../src/dev/ironwildV2Tracks.json';
import shield from '../src/render/protectorTracks.json';
import travel from '../src/sim/protectorTravel.json';
import bank from '../src/render/protectorBody.json';
import {programs} from '../src/dev/IronwildPrograms';
import {mulberry32} from '../src/core/math';
const checkpoint='../tmp/iwbaseline/src/dev/IronwildDuel.js';
const output=process.env.IW_REPORT_DIR||'docs/ironwild/v5/validation/';
const save=(name,data)=>writeFileSync(output+name+'.json',JSON.stringify(data,null,1)+'\n');
const modes=[...Object.keys(swordDrills),...'combo block parry bash run circle brace left right hitguard hitdodge hitreturn break fall rabbitko otterko rabbit1 rabbit2 rabbit3 otter1 otter2 otter3'.split(' ')];
const count=(map,key)=>map[key]=(map[key]||0)+1;
const state=(d,f)=>d.falls.has(f)?f.progress<.31?'fall':f.progress<.46?'ground':'rise':f.execution?'execution':f.phase;
it.skipIf(!process.env.IW_AUDIT)('records rig and transition diagnostics',async()=>{
 const old=process.env.IW_AUDIT==='before';
 const Model=old?(await import(/* @vite-ignore */ checkpoint)).Duel:Duel;
 const tag=old?'before':'after';
 const transitions={},rows={},recovery={};
 const cuts=Object.fromEntries(Object.entries(programs).map(([k,v])=>[k,v.map(x=>x[1])]));
 save('inventory',{rigs:Object.keys(FIGURE),locomotion:motionClips,protector:Object.keys(bank),lab:modes,ranged:cuts,run:Object.keys(runs),melee:Object.keys(meleeTracks),weapons:moves,kay:Object.keys(kay),shield:Object.keys(shield),execution:Object.keys(travel)});
 function run(mode,hz,frames,seed=135){
  const live=mode.startsWith('live'),d=new Model('kite',live?'rival':'trainer',seed),r=d.rival;
  const rep=new ShieldReplay(mode),random=mulberry32(seed),dt=1/hz;
  for(let i=0;i<Math.ceil(92*hz/60);i++)d.step(dt);
  const row=rows[mode+'-'+hz]={events:{},trace:[],max:{},violations:{}};
  let prev=null,input={},streak={},lastState='';
  for(let i=0;i<frames;i++){
   if(live){
    if(i%Math.round((1/6)*hz)===0)input={forward:d.distance>1.6?1:random()-.45,right:random()*2-1,guard:random()<(seed===3?.56:.15),held:random()<.58,attack:random()<.4,dodge:random()<.14,bash:random()<.16,parry:random()<.16};
    d.step(dt,input);input.dodge=input.attack=input.parry=input.bash=false;
   }else rep.step(d);
   for(const cue of d.cues)count(row.events,cue.kind);
   const f=d.enemy,actor=state(d,f),pair=state(d,d.player)+'/'+actor;
   if(pair!==lastState){
    row.trace.push([i,pair]);
    if(lastState)for(const [j,id] of ['rabbit','otter'].entries()){
     const a=lastState.split('/')[j],b=pair.split('/')[j];
     if(a!==b)count(transitions[id]??={},a+' → '+b);
    }
    lastState=pair;
   }
   const vec=(y=0)=>r.root.position.clone().set(0,y,0),world=o=>o.getWorldPosition(vec());
   const held=f.hp>0&&!(f.execution?.target===f&&f.execution.frame>=f.execution.impact);
   function metric(k,value,limit){
    if(!Number.isFinite(value))throw Error(mode+' '+i+' '+k);
    if(!row.max[k]||row.max[k][0]<value)row.max[k]=[+value.toFixed(5),i,pair];
    if(value>limit){
     const v=row.violations[k]??={frames:0,longest:0};
     v.frames++;streak[k]=(streak[k]||0)+1;v.longest=Math.max(streak[k],v.longest);
    }else streak[k]=0;
   }
   const now={held,soles:r.boot.map(world),center:d.longsword.mid.clone(),wrists:r.paws.map(p=>p.mesh.getWorldQuaternion(r.weapon.quaternion.clone())),q:r.weapon.quaternion.clone(),root:world(r.root),p:world(r.weapon),feet:r.support.map(s=>s.planted&&!d.falls.has(f)?s.world.clone():null),arms:[...r.armU,...r.armL,...r.legU,...r.legL].map(o=>o.quaternion.clone()),round:d.match.round};
   if(held){
    for(let j=0;j<2;j++)metric(j?'primary':'support',world(r.paws[j].mesh).distanceTo(r.weapon.localToWorld(vec(j?0:-.144))),.01);
    const axis=vec(1).applyQuaternion(r.weapon.getWorldQuaternion(now.q.clone()));
    metric('palmAxisRadians',Math.max(...now.wrists.map(q=>vec(1).applyQuaternion(q).angleTo(axis))),.08);
    const distance=joint=>{
     const offset=world(joint).sub(now.p);
     return offset.addScaledVector(axis,-Math.max(.1,Math.min(1.27,offset.dot(axis)))).length();
    };
    if(i===({otter3:178,otter2:121,rabbit1:78,run:97,bash:106})[mode]){
     row.probe={
      jointStep:now.arms.map((q,j)=>q.angleTo(prev.arms[j])),
      clearance:[r.spine,r.head,r.hips,...r.legL,...r.armL].map(distance),
      midStep:now.center.distanceTo(prev.center)
     };
    }
    metric('bodyProxyDepth',Math.max(0,.105-distance(r.spine),.11-distance(r.head),.105-distance(r.hips),...r.legL.map(j=>.062-distance(j)),...r.armL.map(j=>.052-distance(j))),.005);
    metric('tipDepth',Math.max(0,-r.weapon.localToWorld(vec(1.27)).y),.01);
    if(prev?.held&&prev.round===now.round){
     metric('wristRadians',Math.max(...now.wrists.map((q,j)=>prev.wrists[j].angleTo(q))),26*dt);
     metric('bladeRadians',prev.q.angleTo(now.q),19*dt);
     metric('hiltTravel',prev.p.distanceTo(now.p),10*dt);
     metric('rootTravel',prev.root.distanceTo(now.root),11*dt);
     metric('jointRadians',Math.max(...prev.arms.map((q,j)=>q.angleTo(now.arms[j]))),35*dt);
     for(let j=0;j<2;j++){
      if(now.feet[j]&&prev.feet[j]){
       metric('plant'+j,now.feet[j].distanceTo(prev.feet[j]),.015);
       metric('sole'+j,now.soles[j].distanceTo(prev.soles[j]),.025);
      }
      else streak['plant'+j]=streak['sole'+j]=0;
     }
    }
   }else streak={};
   prev=now;

  }
  if(!live)recovery[mode]=[rep.contact,rep.recovered,rep.counter,rep.end];
  d.dispose();
 }
 for(const m of modes)run(m,60,/\d$/.test(m)?380:m==='exchange'?1231:m==='riseguard'?446:m==='riseevade'?291:m==='shatter'?317:m==='fall'?311:270);
 save(tag+'-drills',rows);
 for(const hz of [30,60,120])for(const seed of [3,17])run('live'+seed,hz,hz*28,seed);
 save(tag+'-matrix',{transitions,recovery,live:Object.fromEntries(Object.entries(rows).filter(([m])=>m.startsWith('live')))});
 expect(Object.keys(transitions.otter).length).toBeGreaterThan(12);
},240000);

it.skipIf(!process.env.IW_BENCH)('times full detail CPU animation updates',async()=>{
 const base=(await import(/* @vite-ignore */ checkpoint)).Duel;
 const result={},samples={};
 for(const [tag,Model] of [['before',base],['after',Duel]]){
  const pool=Array.from({length:50},(_,j)=>{
   const d=new Model('kite','trainer',135);
   const replay=new ShieldReplay(['chain','turn','shatter','leftcut','cut'][j%5]);
   for(let i=0;i<92;i++)d.step(1/60);
   for(let i=0;i<74+(j*7)%64;i++)replay.step(d);
   return d;
  });
  const measure=n=>{
   const t=performance.now();
   if(n===1){
    const d=pool[0];
    d.rival.tick(d.enemy,1/60,d.elapsed,false,false,d.match.poses[d.enemy.id]);
    d.longsword.solve(d.rival,d.enemy,d.hero,1/60);
   }else for(let j=0;j<n/2;j++)pool[j].pose(1/60);
   return performance.now()-t;
  };
  samples[tag]={measure,pool};
  result[tag]={};
 }
 for(const n of [1,8,32,64,100]){
  const times={before:[],after:[]};
  for(let i=-16;i<60;i++)for(const tag of (i%2?['before','after']:['after','before'])){
   const v=samples[tag].measure(n);
   if(i>=0)times[tag].push(v);
  }
  for(const tag of Object.keys(times)){
   const values=times[tag].sort((a,b)=>a-b);
   result[tag][n]={medianMs:+values[29].toFixed(3),p95Ms:+values[56].toFixed(3)};
  }
 }
 for(const {pool} of Object.values(samples))pool.forEach(d=>d.dispose());
 save('cpu',result);
},240000);


import {Fighter} from '../src/sim/Melee';
import {CLASS_CHARACTER} from '../src/sim/CreatureMovement';
import {MeleeRig} from '../src/render/MeleeRig';
import {lowerGrip,tipHeight} from '../src/render/MeleeArt';
it.skipIf(!process.env.IW_AUDIT)('samples the shared arena rigs across body sizes',async()=>{
 const old=process.env.IW_AUDIT==='before';
 const uri='../tmp/iwbaseline/src/render/MeleeRig.ts';
 const Rig=old?(await import(/* @vite-ignore */ uri)).MeleeRig:MeleeRig;
 const rows={};
 for(const [cls,id] of Object.entries(CLASS_CHARACTER))for(const weapon of Object.keys(tipHeight)){
  const f=new Fighter(0,0,weapon,weapon==='sabre'?'kite':'none');
  f.reset(0,0,0);
  const r=new Rig(f,cls),gap=lowerGrip(weapon),row=rows[id+'/'+weapon]={};
  const v=y=>r.root.position.clone().set(0,y,0);
  for(let i=0;i<720;i++){
   const phase=i%360;
   const attack=phase===36?'slash':phase===132?'thrust':phase===232?'overhead':undefined;
   f.advance(1/60,{attack,side:i>=360?-1:1,guard:phase>=10&&phase<32,dodge:phase===328,right:i>=360?-.72:i>=322?1:0,forward:i>=360?.65:0},[]);
   r.tick(f,1/60,i/60);r.root.updateMatrixWorld(true);
   const track=(k,x,limit)=>{
    expect(Number.isFinite(x)).toBe(true);
    const m=row[k]??={peak:0,frames:0};
    if(x>m.peak&&x>1e-6)Object.assign(m,{peak:+x.toFixed(6),frame:i,phase:f.phase});
    if(x>limit)m.frames++;
   };
   for(let j=gap?0:1;j<2;j++)track(j?'primary':'support',r.paws[j].mesh.getWorldPosition(v(0)).distanceTo(r.weapon.localToWorld(v(j?0:-gap))),.01);
   const a=r.weapon.geometry.attributes.position,m=r.weapon.matrixWorld.elements;
   let low=Infinity;
   for(let j=0;j<a.count;j++)low=Math.min(low,m[1]*a.getX(j)+m[5]*a.getY(j)+m[9]*a.getZ(j)+m[13]);
   track('meshDepth',-low,.01);
  }
  r.dispose();
 }
 save((old?'before':'after')+'-species',rows);
},60000);


it('lands the seeded otter step before release and holds it during the exchange',()=>{
 const d=new Duel('kite','rival',3),random=mulberry32(3);
 const r=d.rival,dt=1/60,anchor=r.root.position.clone();
 let input={},frames=0;
 for(let i=0;i<92;i++)d.step(dt);
 for(let i=0;i<=1284;i++){
  if(i%10===0)input={forward:d.distance>1.6?1:random()-.45,right:random()*2-1,guard:random()<.56,held:random()<.58,attack:random()<.4,dodge:random()<.14,bash:random()<.16,parry:random()<.16};
  d.step(dt,input);
  input.dodge=input.attack=input.parry=input.bash=false;
  if(i<1277)continue;
  expect(d.enemy.phase).toBe('release');
  expect(r.support[0].planted).toBe(true);
  const sole=r.boot[0].getWorldPosition(r.root.position.clone());
  if(!frames)anchor.copy(sole);
  expect(sole.distanceTo(anchor)).toBeLessThan(.01);
  frames++;
 }
 expect(frames).toBe(8);
 d.dispose();
},20000);
