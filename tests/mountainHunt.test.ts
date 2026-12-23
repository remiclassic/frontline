import {afterEach,describe,expect,test} from 'vitest';
import {Match} from '../src/sim/Match';
import {DEFAULT_BATTLE} from '../src/config';
import {EMBER_PASS,SHATTERPEAKS} from '../src/world/MountainMaps';
import {world,run} from './harness';

let m:Match;
afterEach(()=>m?.disposeBattleObjects());
function enter(id:'frostfang'|'stonemaw'){
  const def=id==='frostfang'?EMBER_PASS:SHATTERPEAKS,w=world(def.id,def);
  m=new Match(w.terrain,w.col,w.nav,{hunt:id,training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,map:id==='frostfang'?'frost':'alpine',mode:'tdm',teamSize:4}},[],w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  const b=m.hunt!,p=m.player,h=b.mountain!;
  return {b,p,h};
}
describe.each(['frostfang','stonemaw'] as const)('%s mountain hunt',id=>{
  test('the trail is connected and the player alone can break each seal once',()=>{
    const {b,p,h}=enter(id);
    expect(p.pos.distanceTo(b.pos)).toBeGreaterThan(250);
    expect(b.engaged).toBe(false);
    const mate=m.squad.find(s=>s.ai)!;
    const start=m.ammoBoxes.length;
    let last=b.camp;
    for(const s of h.sites){
      const q=s.pos;
      m.nav.findPath(last.x,last.z,q.x,q.z);
      expect(m.nav.lastPartial).toBe(false);
      last=q;
      const r=m.trace(p.team,q.x,q.y+7,q.z,0,-1,0,10,null);
      expect(r.type).toBe('beast');
      const part=r.part;
      b.hit(mate,s.maxHp,part);
      expect(s.active).toBe(false);
      const before=h.multiplier;
      b.hit(p,s.maxHp,part);b.hit(p,100,part);
      expect(s.active).toBe(true);
      expect(h.multiplier).toBeGreaterThan(before);
      expect(h.pack.members.filter(a=>a.site===s).every(a=>a.routed)).toBe(true);
      expect(m.ammoBoxes).toHaveLength(start+s.id+1);
    }
    expect(h.nearest()).toBeUndefined();
    const n=h.pack.members.length;
    b.hit(p,1,-1);run(m,.12);
    expect(h.pack.members).toHaveLength(n);
    expect(h.report.sites).toBe(3);
  });
});
test('a wolf landing on the burning trail melts its guard and opens a six second window',()=>{
  const {b,p,h}=enter('frostfang');
  const q=h.sites[2].pos;
  b.hit(p,500,m.trace(p.team,q.x,q.y+7,q.z,0,-1,0,10,null).part);
  expect(h.heated(q)).toBe(true);
  p.pos.copy(q);
  b.pos.copy(q);b.pos.x+=12;b.pos.y=m.terrain.heightAt(b.pos.x,b.pos.z);
  for(let i=0;i<120&&b.state!=='windup';i++)b.update(.05);
  expect(b.attack).toBe('pounce');
  p.pos.z+=11;
  for(let i=0;i<65&&!h.opening;i++)b.update(.05);
  expect(h.opening).toBe(true);
  expect(b.remaining).toBeCloseTo(6);
  expect(h.report.openings).toBe(1);
  expect(b.deflecting).toBe(false);
});
test('an airborne crossing staggers the elder, even if the player lands after the wave front',()=>{
  const {b,p,h}=enter('stonemaw');
  p.pos.copy(b.pos);p.pos.x-=11;p.pos.y=m.terrain.heightAt(p.pos.x,p.pos.z);
  for(let i=0;i<130&&b.state!=='attack';i++)b.update(.05);
  expect(b.attack).toBe('quake');
  for(let i=0;i<40&&!h.opening;i++){
    p.airborne=b.progress>.49&&b.progress<.67;
    b.update(.05);
  }
  expect(h.jumped).toBe(true);
  expect(b.remaining).toBeCloseTo(4.8);
  expect(h.opening).toBe(true);
});
