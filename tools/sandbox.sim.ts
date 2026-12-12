import {it,expect} from 'vitest';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {writeFileSync} from 'node:fs';

// Offline fixed-step simulation only. CPU costs include JS runtime and garbage collection.
it('profile the five team sizes across sandbox workloads',()=>{
  const results=[];
  const mean=(a:number[])=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(4);
  for(const scenario of ['infantry','settlement','fleet','destruction','siege','combined']){
    const siege=scenario==='siege'||scenario==='combined';
    const breaking=scenario==='destruction'||scenario==='combined';
    const w=world(siege?'oakheart':scenario==='settlement'?'iron':'valley');
    for(const teamSize of [6,12,20,32,50]){
      seed(8400+teamSize);
      const m=match(w,{teamSize,mode:siege?'siege':'conquest',hazards:breaking,morale:siege,
        events:false,vehicles:['fleet','combined','siege'].includes(scenario),transport:scenario==='fleet'?'amphibian':'standard'});
      expect(m.soldiers.length).toBe(teamSize*2);
      const ticks:number[]=[],ai:number[]=[],vehicles:number[]=[],nav:number[]=[];
      let damage=0,peak=0,crewed=0;
      const parts=m.dyn.sections.filter(p=>p.kind!=='gate');
      const startHeap=process.memoryUsage().heapUsed;
      for(let i=0;i<720;i++){
        const t=performance.now();
        if(breaking && i>=120 && i%10===0 && damage<parts.length) m.damageSection(parts[damage++],3);
        m.update(0.05);
        if(i<120) continue;
        ticks.push(performance.now()-t);
        ai.push(m.aiMs); vehicles.push(m.vehicleMs); nav.push(m.navMs);
        peak=Math.max(peak,m.smokes.length);
        crewed=Math.max(crewed,m.vehicles.filter(v=>v.occupied).length);
      }
      expect(sane(m)).toBe('');
      const heapDeltaMiB=+((process.memoryUsage().heapUsed-startHeap)/1048576).toFixed(1);
      results.push({scenario,teamSize,meanMs:mean(ticks),p95Ms:+ticks.sort((a,b)=>a-b)[569].toFixed(3),aiMs:mean(ai),
        vehicleMs:mean(vehicles),navFlushMs:mean(nav),heapDeltaMiB,sections:damage,peakSmoke:peak,peakCrewed:crewed});
      cleanup(w,m);
    }
  }
  writeFileSync('docs/phase8-simulation.json',JSON.stringify(results,null,2)+'\n');
});
