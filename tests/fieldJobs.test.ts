import {expect,test,onTestFinished} from 'vitest';
import {complete,jobs,ward} from '../src/sim/FieldJobs';
import {world,match,cleanup} from './harness';
import {motionClips} from '../src/render/creatures/LibraryPose';
import {takes} from '../src/watch/takes';
import {stops} from '../src/watch/Road';
import {lengthOf} from '../src/watch/FieldKit';

function fixture(){
  const w=world('valley'),m=match(w,{teamSize:5,events:false,vehicles:false},{cls:'leader'});
  onTestFinished(()=>cleanup(w,m));
  m.deployPlayer('hq');
  const s=m.player,friend=m.teams[s.team].find(x=>x!==s)!,enemy=m.teams[1-s.team][0];
  for(const a of [s,friend,enemy]){a.state='alive';a.hp=100;a.vehicle=null;}
  s.pos.set(0,110,0);s.yaw=0;friend.pos.set(1,110,1);enemy.pos.set(0,110,-1.4);
  return {m,s,friend,enemy};
}
test('all route performances have an in-world job or an existing directional gait',()=>{
  const moves=new Set(jobs.flatMap(j=>j.moves));
  expect(jobs.length).toBe(19);
  for(const move of stops.flatMap(stop=>stop.routes.flatMap(r=>r.moves))){
    if(!move.includes('Run01_'))expect(moves.has(move),move).toBe(true);
  }
  for(const key of moves){
    expect(motionClips.some(k=>k===key)||('M_'+key in takes&&'F_'+key in takes),key).toBe(true);
    expect(lengthOf(key),key).toBeGreaterThan(0);
  }
});
test('wards absorb only enemy damage, do not stack and expire',()=>{
  const {s,m,enemy}=fixture();
  complete(m,s,'guard');ward(s,m.time,15);
  expect(s.wardPoints).toBe(30);
  m.damage(s,12,enemy);
  expect(s.hp).toBe(100);expect(s.wardPoints).toBe(18);
  m.time+=11;m.damage(s,12,enemy);
  expect(s.hp).toBe(88);
});
test('healing respects range, team and maximum health',()=>{
  const {s,m,enemy,friend}=fixture();
  s.hp=98;friend.hp=enemy.hp=40;
  complete(m,s,'tend');
  expect([s.hp,friend.hp,enemy.hp]).toEqual([100,55,40]);
  friend.pos.x=20;complete(m,s,'tend');expect(friend.hp).toBe(55);
});
test('a rescue consumes a dressing and treats nearby bleeding',()=>{
  const {s,m,friend}=fixture();friend.bleed=3;s.bandages=1;
  complete(m,s,'rescue');expect(friend.bleed).toBe(0);expect(s.bandages).toBe(0);
});
test('a sweep cannot reach behind or outside the contact radius',()=>{
  const {m,s,enemy}=fixture();
  enemy.pos.z=1;complete(m,s,'reach');expect(enemy.hp).toBe(100);
  enemy.pos.z=-5;complete(m,s,'reach');expect(enemy.hp).toBe(100);
  enemy.pos.z=-1.5;complete(m,s,'reach');expect(enemy.hp).toBeLessThan(100);
});
