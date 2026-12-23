import {afterEach, describe, expect, test} from 'vitest';
import {DEFAULT_BATTLE} from '../src/config';
import {Match} from '../src/sim/Match';
import {mountainMove, type MountainMinion} from '../src/sim/MountainPack';
import {EMBER_PASS, SHATTERPEAKS} from '../src/world/MountainMaps';
import {world} from './harness';

let m:Match;
afterEach(()=>m?.disposeBattleObjects());

describe.each(['frostfang','stonemaw'] as const)('%s sentries',id=>{
  function launch(){
    const def=id==='frostfang'?EMBER_PASS:SHATTERPEAKS;
    const w=world(def.id,def);
    m=new Match(w.terrain,w.col,w.nav,{hunt:id,training:false,playerTeam:0,playerClass:'rifleman',
      battle:{...DEFAULT_BATTLE,map:id==='frostfang'?'frost':'alpine',teamSize:4,mode:'tdm'}},
      [],w.builder.dyn);
    expect(m.deployPlayer('hq')).toBe(true);
    return m.hunt!.mountain!;
  }
  test('the three patrols wander independently, avoid stacking and leave camp safe',()=>{
    const {pack,sites,frost}=launch(),units=pack.members;
    const starts=units.map(a=>a.pos.clone());
    for(const site of sites){
      const group=units.filter(a=>a.site===site);
      expect(group.length).toBeGreaterThanOrEqual(4);
      expect(group.filter(a=>a.leader)).toHaveLength(1);
    }
    expect(units.some(a=>!a.site)).toBe(true);
    let gap=Infinity;
    for(let i=0;i<270;i++){
      m.update(.05);
      for(const a of units)for(const b of units)if(a.id<b.id){
        gap=Math.min(gap,Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)
          -mountainMove(frost,a.leader).size-mountainMove(frost,b.leader).size);
      }
    }
    expect(gap).toBeGreaterThanOrEqual(-.001);
    expect(units.every(a=>a.hp&&!a.alert)).toBe(true);
    expect(units.filter(a=>starts[a.id].distanceTo(a.pos)>1).length).toBeGreaterThan(units.length/2);
  });

  test('the party can target each guardian and a fallen one never intercepts another hit',()=>{
    const {pack}=launch();
    const leaders=pack.members.filter(a=>a.leader);
    for(const a of leaders){
      const ray=()=>m.trace(m.player.team,a.pos.x,a.pos.y+4,a.pos.z,0,-1,0,4,null);
      const part=-2-a.id;
      expect(ray().part).toBe(part);
      const balance=m.shop.credits;
      const count=pack.tally;
      pack.hit(m.player,a.maxHp,part);
      pack.hit(m.player,a.maxHp,part);
      expect(a.phase).toBe('fallen');
      expect(ray().part).not.toBe(part);
      expect(pack.tally).toBe(count+1);
      expect(m.shop.credits-balance).toBe(75);
    }
  });

  test('the response advances through a visible warning and commits to a leap or roll',()=>{
    const {pack,frost}=launch();
    const warnings=new Map<number,{time:number;yaw:number}>();
    m.ev.on('mountainWindup',(a:MountainMinion)=>warnings.set(a.id,{time:m.time,yaw:a.yaw}));
    pack.call();
    let committed=false;
    for(let i=0;i<300&&!committed;i++){
      m.update(.05);
      for(const a of pack.members){
        if(a.phase!=='lunge'||a.leader||a.progress<.2)continue;
        const warning=warnings.get(a.id)!;
        expect(m.time-warning.time).toBeGreaterThanOrEqual(mountainMove(frost,false).tell);
        expect(a.yaw).toBe(warning.yaw);
        const height=a.pos.y-m.terrain.heightAt(a.pos.x,a.pos.z);
        if(frost)expect(height).toBeGreaterThan(0);
        else expect(height).toBeCloseTo(0);
        committed=true;
      }
    }
    expect(committed).toBe(true);
  });

  test('a call only draws help once per unfinished site and a completed site routes the answering pair',()=>{
    const hunt=launch(),{pack,sites}=hunt;
    const replies:MountainMinion[]=[];
    m.ev.on('mountainSpawn',a=>replies.push(a));
    hunt.hitSite(m.player,sites[0].maxHp,-100-sites[0].id);
    pack.call();pack.call();
    expect(replies.length).toBeGreaterThan(0);
    expect(replies.length).toBeLessThanOrEqual(4);
    expect(replies.every(a=>a.site!==sites[0]&&a.phase==='emerge')).toBe(true);
    const second=replies[0].site!;
    for(let i=0;i<21;i++)m.update(.05);
    hunt.hitSite(m.player,second.maxHp,-100-second.id);
    for(let i=0;i<120;i++)m.update(.05);
    const scattered=pack.members.filter(a=>a.site?.active&&a.hp);
    expect(scattered.length).toBeGreaterThan(0);
    expect(scattered.every(a=>a.routed&&!a.alert&&!a.target)).toBe(true);
  });
});
