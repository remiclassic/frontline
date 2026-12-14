import {test,expect} from 'vitest';
import {world,seed,cleanup,sane} from '../tests/harness';
import {Match} from '../src/sim/Match';
import {nightBattle} from '../src/sim/ZombieSurvival';

// A stationary squad, with and without player assistance. Test real pursuit,
// reloads, revives and the cost of staying on Printer Street through the rush.
test('Hollow Night pressure through five waves',()=>{
  const w=world('mourning');
  for (const difficulty of ['story','normal','nightmare'] as const) for (const interval of [0,.42,.24]) {
    seed(427);
    const m=new Match(w.terrain,w.col,w.nav,{training:false,playerClass:'rifleman',playerTeam:0,
      zombies:difficulty,battle:nightBattle()},w.builder.vehicleSpawns,w.builder.dyn);
    const n=m.zombies!,p=m.player;
    m.deployPlayer('hq');
    const report:string[]=[];
    let downs=0,last=0;
    m.ev.on('down',()=>downs++);
    const log=()=>report.push([n.wave,Math.round(m.time),n.kills,p.kills,downs].join('/'));
    m.ev.on('nightBreak',log);
    while (!m.over && n.phase!=='escape' && m.time<440) {
      m.update(.05);
      if (!interval || p.state!=='alive' || m.time-last<interval || p.reloadT>0) continue;
      if (!p.slot.ammo) {p.reloadT=p.slot.def.reload;continue;}
      const enemy=m.teams[1].filter(e=>e.state==='alive' && p.dist2(e)<26**2).sort((a,b)=>p.dist2(a)-p.dist2(b))[0];
      if (!enemy) continue;
      const d=enemy.pos.clone().sub(p.pos);
      d.y+=(Math.random()<.18?1.65:1.2)-p.eye;
      d.normalize();
      m.fireGun(p,p.pos.x,p.pos.y+p.eye,p.pos.z,d.x,d.y,d.z);
      last=m.time;
    }
    log();
    console.log(difficulty,interval,n.phase,m.endReason,report.join(' '));
    expect(sane(m)).toBe('');
    expect(m.time).toBeLessThan(440);
    cleanup(w,m);
  }
});
