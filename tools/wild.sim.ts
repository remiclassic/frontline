/**
 * Opt-in CPU benchmark. Run from the repository root:
 * npx vitest run --config tools/vitest.balance.config.ts tools/wild.sim.ts --silent=false --reporter=verbose
 *
 * Measures only the synchronous WildDirector.update call, including creature
 * movement, sensing, attacks and collision in Green Valley. 100 stationary
 * soldiers are kept alive so target density can't drop as a run progresses.
 * Does not measure the soldier AI, player input, model animation or GPU.
 */
import { it, expect } from 'vitest';
import { cpus } from 'node:os';
import { WildDirector } from '../src/sim/WildDirector';
import { world, match, seed } from '../tests/harness';

it('reports Green Valley creature simulation CPU time per 60 Hz tick',()=>{
  const rows=[];
  const w=world('valley');
  const dens=[{x:-110,z:50},{x:110,z:-50},{x:-80,z:-80},{x:80,z:80}];
  for(const population of [50,100,200,300,500] as const) {
    seed(18);
    const m=match(w,{teamSize:50,vehicles:false,seed:1711,destruction:false});
    try {
      const d=new WildDirector(m,{population,difficulty:5,dens,phase:()=>m.time<4?2:3,onKill:()=>{}});
      const points=m.soldiers.map(s=>{
        const den=dens[s.id%dens.length],x=den.x+s.id%13,z=den.z+s.id%17;
        return s.pos.clone().set(x,w.terrain.heightAt(x,z),z);
      });
      const times:number[]=[];
      let hits=0;
      m.ev.on('hurt',()=>{if(m.time>=5)hits++;});
      for(let i=0;i<1200;i++) {
        m.time=(i+1)/60;
        for(const [j,s] of m.soldiers.entries()) {
          s.state='alive';
          s.hp=100;
          s.pos.copy(points[j]);
        }
        const t0=performance.now();
        d.update(1/60);
        const ms=performance.now()-t0;
        if(i>=300) {
          times.push(ms);
          expect(d.beasts.length).toBe(population);
        }
      }
      times.sort((a,b)=>a-b);
      const round=(n:number)=>Number(n.toFixed(3));
      const percentile=(p:number)=>round(times[Math.floor(p*times.length)]);
      rows.push({population,ticks:times.length,hits,
        meanMs:round(times.reduce((n,v)=>n+v,0)/times.length),
        medianMs:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99)});
    } finally { m.disposeBattleObjects(); }
  }
  console.log(process.version,cpus()[0].model);
  console.table(rows);
});
