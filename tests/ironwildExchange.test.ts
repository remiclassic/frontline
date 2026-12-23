import {it,expect} from 'vitest';
import {Duel} from '../src/dev/IronwildDuel';
import {ShieldReplay,ridgeHeight} from '../src/dev/IronwildShieldReplay';
import {BladeSweep} from '../src/dev/IronwildSweep';
import {BoxGeometry,Mesh,Vector3} from 'three/webgpu';

const dt=1/60;
function ready(physical=true){
 const d=new Duel('kite','trainer',135,physical);
 for(let i=0;i<92;i++)d.step(dt);
 return d;
}
it('keeps simulation results identical through 30 seconds of mixed attacks',()=>{
 const a=ready(),b=ready(false),x=new ShieldReplay('spar'),y=new ShieldReplay('spar');
 const outcomes=new Set(),strikes=new Set();
 let contacts=0;
 try{
  for(let i=0;i<1800;i++){
   x.step(a);y.step(b);
   for(const key of ['player','enemy'] as const){
    const f=a[key],g=b[key];
    if(f.hp!==g.hp||f.phase!==g.phase||f.stamina!==g.stamina||f.x!==g.x||f.z!==g.z||f.remaining!==g.remaining)
     throw Error('State divergence at tick '+i);
   }
   if(a.player.phase==='release')strikes.add(a.player.strike);
   outcomes.add(a.hero.pose.exchange.outcome);
   for(const cue of a.cues)if(cue.contactPoint&&!cue.take){
    expect(Number.isFinite(cue.contactPoint.length())).toBe(true);contacts++;
   }
  }
  expect([...strikes]).toEqual(expect.arrayContaining(['slash','thrust','overhead']));
  expect([...outcomes]).toEqual(expect.arrayContaining(['miss','hit','block','evade','break']));
  expect(contacts).toBeGreaterThan(0);
 }finally{a.dispose();b.dispose()}
},30000);
it('loads the overhead without bypassing windup or spending extra stamina',()=>{
 const d=ready();
 try{
  const p=d.player;
  for(let i=0;i<25;i++)d.step(dt,{charge:true});
  expect(p.phase).toBe('idle');
  expect(d.hero.pose.exchange.charge).toBeGreaterThan(.4);
  const before=p.stamina;
  d.step(dt);
  expect(p.strike).toBe('overhead');
  expect(p.phase).toBe('windup');
  expect(p.stamina).toBeLessThan(before);
  d.step(dt,{feint:true});
  expect(p.phase).toBe('feint');
 }finally{d.dispose()}
});
it('keeps a reverse input through the combo window',()=>{
 const d=ready();
 try{
  d.step(dt,{attack:true});
  for(let i=0;i<60&&d.player.phase!=='release';i++)d.step(dt);
  d.step(dt,{attack:true,side:-1});
  for(let i=0;i<40&&d.player.combo===1;i++)d.step(dt);
  expect(d.player.combo).toBe(2);
  expect(d.player.side).toBe(-1);
 }finally{d.dispose()}
});
it('detects a thin shield and a rail crossed entirely between ticks',()=>{
 const sweep=new BladeSweep(false);
 const shield=new Mesh(new BoxGeometry(.3,.4,.02));
 const weapon=new Mesh();
 shield.position.y=.8;shield.updateMatrixWorld();
 for(const z of [-.32,.32]){
  weapon.position.z=z;weapon.updateMatrixWorld();sweep.sample({weapon});
 }
 expect(Math.abs(sweep.contact({shield},true).z)).toBeCloseTo(.01);
 for(const z of [8.2,8.9]){
  weapon.position.set(0,.05,z);weapon.updateMatrixWorld();sweep.sample({weapon});
 }
 expect(sweep.rail()?.z).toBeCloseTo(8.6);
 shield.geometry.dispose();weapon.geometry.dispose();
});
for(const mode of ['leap','charge','backcut','bind']){
 it('plays '+mode+' through recovery with a single resolved contact',()=>{
  const d=ready(),replay=new ShieldReplay(mode);
  let lift=0,bind=0,evaded=false,landed=0;
  try{
   for(let frame=0;frame<192;frame++){
    replay.step(d);
    lift=Math.max(lift,d.hero.root.position.y);
    if(d.longsword.contact)bind++;
    if(d.player.evadeCounter)evaded=true;
    for(const cue of d.cues)if(cue.from===d.hero&&['hit','block'].includes(cue.kind))landed++;
   }
   if(mode==='leap')expect(lift).toBeGreaterThan(.24);
   if(mode==='bind')expect(bind).toBeGreaterThan(4);
   if(mode==='backcut')expect(evaded).toBe(true);
   expect(landed).toBe(1);
  }finally{d.dispose()}
 });
}
it('keeps both fighters on the practice slope while circling and blocking',()=>{
 const d=new Duel('kite','trainer',135),rep=new ShieldReplay('ridge');
 d.hero.ground=d.rival.ground=ridgeHeight;
 for(let i=0;i<92;i++)d.step(dt);
 let count=0,peak=0,low=0,contact=0;
 try{
  for(let i=0;i<195;i++){
   rep.step(d);
   contact+=d.cues.filter(c=>c.kind==='block').length;
   for(const r of [d.hero,d.rival])for(let k=0;k<2;k++){
    const p=r.boot[k].getWorldPosition(new Vector3());
    const y=p.y-ridgeHeight(p.x,p.z);
    if(r.support[k].planted){peak=Math.max(peak,y);low=Math.min(low,y);count++}
   }
  }
  expect(peak).toBeLessThan(.03);
  expect(low).toBeGreaterThan(-.01);
  expect(count).toBeGreaterThan(300);
  expect(contact).toBe(2);
 }finally{d.dispose()}
});
