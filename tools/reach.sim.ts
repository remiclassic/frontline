// Full guided games, separate from the short deterministic unit tests.
// npx vitest run --config tools/vitest.balance.config.ts tools/reach.sim.ts
import { expect, test } from 'vitest';
import { flagshipBattle } from '../src/core/Battlefields';
import { clamp, yawTo } from '../src/core/math';
import { BattleClock } from '../src/sim/BattleClock';
import { cleanup, match, sane, seed, world } from '../tests/harness';

const seeds=(process.env.REACH_SEEDS || '31,34,37').split(',').map(Number);
const routes=(process.env.REACH_ROUTES || 'idle,both,turret,pilot').split(',');
for (const route of routes) for(const low of [true,false]) for (const n of seeds) {
  const size=low?12:18;
  test(route+' · '+size+' per side · seed '+n,()=>{
    const w=world('titans-reach',undefined,true);
    seed(n);
    const m=match(w,flagshipBattle(low),{cls:'leader'});
    const p=m.player,c=m.colossus!,u=c.units[0],a=c.assault!,ch=a.chains,t=a.turrets;
    const first=m.objectives[0].def;
    const history:string[]=[];
    const log=(s:string)=>history.push(Math.floor(m.time)+' '+s);
    m.ev.on('capture',({obj,team})=>{if(!team)log(obj.def.id);});
    let asked=false,last='',banner=false,seenG=false;
    let wraps=0,heldInAir=false;
    const rescues:string[]=[];
    const pilot=(yaw:number,pitch:number,forward=0,strafe=0,boost=false,fire=false,cable=false)=>{
      const climb=wraps && !t.flight.circle && t.flight.pos.y<108?1:0;
      t.pilot(yaw,pitch,forward,strafe,climb,boost,fire,cable,16/9);
    };
    const start=performance.now();
    try {
      m.deployPlayer('hq');
      if(route==='pilot'){
        expect(t.enter()).toBe(true);
      }else if(route==='turret'){
        expect(t.enter()).toBe(true);
        t.control(t.station!.yaw,t.station!.pitch,false,true);
        expect(t.boarding).toBe(true);
        asked=true;
      }else p.pos.set(first.x,m.terrain.heightAt(first.x,first.z),first.z);
      while(!m.over && m.time<m.duration+10) {
        if(!asked && m.objectives[0].owner===0 && c.available(p,'ramp'))asked=c.command(p,'ramp');
        m.update(BattleClock.step);
        if(m.rewards?.pending)m.rewards.choose('Scout');
        const event=ch.stage+ch.phase;
        if(event!==last) {
          last=event;
          if(ch.stage)log(event);
          if(route==='pilot' && ch.phase==='resolved'){
            expect(ch.shieldLost || ch.liftLost).toBe(false);
            rescues.push(ch.stage);
          }
        }
        if(ch.banner==='secured'&&!banner){log('post');banner=true;}
        if(ch.stage==='G' && ch.phase==='snared')seenG=true;
        if(route==='pilot'){
          // Launch at camp. Use only the regular sight, cable and movement
          // controls for both wraps, all five releases and the final hold.
          const f=t.flight,r=t.rival;
          if(!asked)asked=t.launch();
          if(!f.active && !a.revealing)throw Error(history.join(', ')+' · Pilot '+p.state+' at '+m.time);
          if(t.airTrips>wraps){wraps=t.airTrips;log('wrap '+wraps);}
          if(a.holding && f.active && a.holdProgress>=.99)heldInAir=true;
          if(f.phase!=='flying' || m.over || a.complete)continue;
          if(f.circle){
            pilot(f.aimYaw,f.aimPitch,0,wraps?-1:1,true);
            continue;
          }
          const hook=t.targets.find(q=>q.kind==='free') ?? t.targets.find(q=>q.kind==='trip');
          if(hook){
            const d=hook.pos.clone().sub(f.pos);
            pilot(yawTo(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),0,0,false,false,true);
            continue;
          }
          const goal=r.active && !r.fallen && u.target>=5?r.unit.pos:m.objectives[a.holding?6:u.target].def;
          const x=goal.x-f.pos.x,z=goal.z-f.pos.z,distance=Math.hypot(x,z);
          if(distance>6)pilot(yawTo(x,z),-.15,clamp(distance/28,0,1),0,distance>62);
          else {
            const flier=t.raid.craft.find(q=>!q.falling && q.firedAt===-Infinity);
            if(!flier)pilot(f.aimYaw,f.aimPitch);
            else {
              const d=flier.pos.clone().sub(t.eye);
              pilot(yawTo(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),0,0,false,true);
            }
          }
          continue;
        }
        if(route==='turret'){
          if(t.boarding || m.over || a.complete)continue;
          if(!t.seated && !t.enter())continue;
          const hook=t.targets.find(q=>q.kind==='free') ?? t.targets.find(q=>q.kind==='trip');
          const flier=t.raid.craft.find(f=>!f.falling && f.firedAt===-Infinity);
          const aim=hook?.pos??flier?.pos;
          if(aim){
            const d=aim.clone().sub(t.eye);
            t.control(Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),!hook,!!hook);
          }else t.control(t.station!.yaw,t.station!.pitch,false,false);
          continue;
        }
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
      expect(asked && (route==='pilot'?heldInAir:c.riding(p))).toBe(true);
      expect(m.over).toBe(true);
      if(route==='idle'){
        expect(ch.phase).toBe('lost');
        expect(m.winner).toBe(1);
      } else {
        expect(seenG).toBe(true);
        expect(a.complete).toBe(true);
        expect(m.winner).toBe(0);
        if(route==='both'||route==='turret'||route==='pilot')expect(banner).toBe(true);
        if(route==='pilot'){
          expect(wraps).toBe(2);
          expect(rescues).toEqual(['B','C','F','G']);
        }
        if(route==='turret'||route==='pilot'){
          expect(t.trips).toBe(2);
          expect(t.raid.kills).toBeGreaterThan(0);
        }
        if(route==='shield')expect(banner).toBe(false);
      }
    } finally { cleanup(w,m); }
  });
}
