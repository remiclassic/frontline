// Full guided games, separate from the short deterministic unit tests.
// npx vitest run --config tools/vitest.balance.config.ts tools/reach.sim.ts
import { expect, test } from 'vitest';
import { flagshipBattle } from '../src/core/Battlefields';
import { BattleClock } from '../src/sim/BattleClock';
import { cleanup, match, sane, seed, world } from '../tests/harness';

const seeds=(process.env.REACH_SEEDS || '31,34,37').split(',').map(Number);
const routes=(process.env.REACH_ROUTES || 'idle,both').split(',');
for (const route of routes) for(const low of [true,false]) for (const n of seeds) {
  const size=low?12:18;
  test(route+' · '+size+' per side · seed '+n,()=>{
    const w=world('titans-reach',undefined,true);
    seed(n);
    const m=match(w,flagshipBattle(low),{cls:'leader'});
    const p=m.player,c=m.colossus!,u=c.units[0],a=c.assault!,ch=a.chains;
    const first=m.objectives[0].def;
    const history:string[]=[];
    const log=(s:string)=>history.push(Math.floor(m.time)+' '+s);
    m.ev.on('capture',({obj,team})=>{if(!team)log(obj.def.id);});
    let asked=false,last='',banner=false,seenG=false;
    const start=performance.now();
    try {
      m.deployPlayer('hq');
      p.pos.set(first.x,m.terrain.heightAt(first.x,first.z),first.z);
      while(!m.over && m.time<m.duration+10) {
        if(!asked && m.objectives[0].owner===0 && c.available(p,'ramp'))asked=c.command(p,'ramp');
        m.update(BattleClock.step);
        if(m.rewards?.pending)m.rewards.choose('Scout');
        const event=ch.stage+ch.phase;
        if(event!==last) {
          last=event;
          if(ch.stage)log(event);
        }
        if(ch.banner==='secured'&&!banner){log('post');banner=true;}
        if(ch.stage==='G' && ch.phase==='snared')seenG=true;
        if(route==='idle'||p.state!=='alive'||p.cooldown>0||p.slot.ammo<=0)continue;
        for(const side of [0,1] as const) {
          const lock=ch.sides[side];
          if(!lock.active || ch.stage==='C' && (route==='palm'&&!side || route==='shield'&&side))continue;
          const eye=p.pos.clone();eye.y+=p.eye;
          const aim=lock.lock.clone().sub(eye).normalize();
          const hit=m.trace(0,eye.x,eye.y,eye.z,aim.x,aim.y,aim.z,200,null,p);
          if(hit.type==='chain' && hit.part===side)m.fireGun(p,eye.x,eye.y,eye.z,aim.x,aim.y,aim.z);
          break;
        }
      }
      console.log(history.join(', '),m.endReason,Math.round(m.time)+'s',
        ((performance.now()-start)*BattleClock.step/m.time).toFixed(3)+' ms/tick');
      expect(sane(m)).toBe('');
      expect(asked && c.riding(p)).toBe(true);
      expect(m.over).toBe(true);
      if(route==='idle'){
        expect(ch.phase).toBe('lost');
        expect(m.winner).toBe(1);
      } else {
        expect(seenG).toBe(true);
        expect(a.complete).toBe(true);
        expect(m.winner).toBe(0);
        if(route==='both')expect(banner).toBe(true);
        if(route==='shield')expect(banner).toBe(false);
      }
    } finally { cleanup(w,m); }
  });
}
