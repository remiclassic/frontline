import { expect,test } from 'vitest';
import { Scene,Vector3 } from 'three/webgpu';
import { BIG_VALLEY } from '../src/world/BigValley';
import { Match } from '../src/sim/Match';
import { DEFAULT_BATTLE } from '../src/config';
import { ValleyView } from '../src/render/ValleyView';
import { run,seed,world,sane } from './harness';

test('Big Valley search, herd, terrain traps and damage windows',()=>{
  const w=world(BIG_VALLEY.id,BIG_VALLEY,true);
  seed(3731);
  const permanent=new Set(w.col.all);
  const m=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  const p=m.player,b=m.hunt!,v=b.valley!;
  const view=new ValleyView(new Scene(),m);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    expect(p.pos.distanceTo(b.pos)).toBeGreaterThan(300);
    expect(v.trees.size).toBeGreaterThan(9000);
    expect(v.rocks.length).toBeGreaterThan(80);
    const origin=b.pos.clone();
    run(m,28,.05);
    view.update();
    expect(b.engaged).toBe(false);
    expect(b.pos.distanceTo(origin)).toBeGreaterThan(35);
    expect(v.fallen.length).toBeGreaterThan(2);
    const tree=v.trees.values().next().value!;
    v.clearTrees(tree.pos,0);
    p.pos.copy(tree.pos);p.pos.z-=5;
    const health=p.hp;
    v.update(.84);
    expect(p.hp).toBeLessThan(health);
    expect(p.knockdownT).toBeGreaterThan(0);
    p.pos.copy(b.camp);
    const pig=v.herd.find(a=>!a.leader&&!a.pack&&!a.cave)!;
    pig.pos.copy(v.bogs[0]);pig.alert=true;
    v.update(.1);
    expect(pig.stuck).toBeGreaterThan(m.time);
    expect(pig.speed).toBe(0);
    const cave=v.caves[0],lead=v.leaders[0],credits=m.shop.credits;
    const shoot=(a:typeof lead)=>{
      const r=a.cave?2.45:1.55;
      const ray=m.trace(p.team,a.pos.x,a.pos.y+r,a.pos.z+r+.2,0,0,-1,6,null);
      expect(ray.part).toBe(-2-v.herd.indexOf(a));
      b.hit(p,a.maxHp,ray.part);
      expect(a.hp).toBe(0);
    };
    shoot(lead);shoot(cave);
    expect(m.shop.credits-credits).toBe(75);
    p.pos.copy(v.bogs[0]);
    expect(v.footing(p)).toBe(0);
    p.pos.copy(b.camp);
    expect(v.footing(p)).toBe(1);
    b.hit(p,10,-1);
    const hp=b.hp;
    b.hit(p,250,0);
    expect(b.hp).toBe(hp);
    run(m,.15);
    expect(v.leaders.slice(1).every(a=>a.alert)).toBe(true);
    const charge=(q:Vector3,d:number)=>{
      b.pos.copy(q);b.pos.z+=d;b.pos.y=m.terrain.heightAt(b.pos.x,b.pos.z);
      b.yaw=0;b.state='windup';b.attack='charge';b.progress=1;
      run(m,.45,.025);
      expect(b.state).toBe('stagger');
      expect(b.deflecting).toBe(false);
    };
    charge(v.rocks[0],8);
    b.hit(p,100,-1);expect(b.hp).toBe(hp-100);
    charge(v.bogs[0],16);
    expect(v.trapped).toBe(true);
    const before=v.leaders.map(a=>a.pos.distanceTo(p.pos));
    // Check immediately after leaving the mud. A later rush can
    // legitimately land another stun before the packs reach camp.
    run(m,b.remaining+.1,.05);
    expect(b.deflecting).toBe(true);
    run(m,26,.05);
    for(const i of [1,2])expect(v.leaders[i].pos.distanceTo(p.pos)).toBeLessThan(before[i]-75);
    expect(v.herd.some(a=>a.home&&a.home!==cave)).toBe(true);
    expect(v.herd.some(a=>a.home===cave)).toBe(false);
    charge(v.rocks[0],8);
    b.hit(p,b.maxHp,-1);
    expect(b.state).toBe('fallen');
    run(m,1.4);
    if(p.state!=='alive')m.spawn(p,'hq');
    p.pos.copy(b.pos);p.knockdownT=0;
    expect(b.harvest()).toBe(true);
    run(m,.1);
    expect(m.winner).toBe(p.team);
    expect(sane(m)).toBe('');
    view.update();
  }finally{view.dispose();m.disposeBattleObjects();}
  expect(w.col.all.every(c=>permanent.has(c))).toBe(true);
});
