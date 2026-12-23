import {it,expect} from 'vitest';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {writeFileSync} from 'node:fs';

// Offline fixed-step simulation only. CPU costs include JS runtime and garbage collection.
it('profile the five team sizes across sandbox workloads',()=>{
  const results=[];
  const mean=(a:number[])=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(4);
  for(const scenario of ['infantry','settlement','fleet','destruction','siege','combined','indoor','medical','recovery','crowns','skirmish','caches']){
    const siege=scenario==='siege'||scenario==='combined';
    const breaking=scenario==='destruction'||scenario==='combined';
    const w=world(siege||scenario==='indoor'?'oakheart':scenario==='settlement'?'iron':'valley');
    for(const teamSize of [6,12,20,32,50]){
      seed(8400+teamSize);
      const m=match(w,{teamSize,mode:scenario==='crowns'||scenario==='skirmish'||scenario==='caches'?scenario:siege?'siege':'conquest',hazards:breaking,morale:siege,
        events:false,vehicles:['medical','recovery','fleet','combined','siege'].includes(scenario),transport:scenario==='recovery'?'recovery':scenario==='fleet'?'amphibian':'standard'});
      expect(m.soldiers.length).toBe(teamSize*2);
      if (scenario==='recovery') {
        const rig=m.vehicles.find(q=>q.team===0 && q.variant==='recovery')!;
        const truck=m.vehicles.find(q=>q.team===0 && q.type==='truck')!;
        const driver=m.teams[0].find(s=>s.ai)!;
        m.spawn(driver,'hq'); expect(m.ai.crew(driver,rig,0)).toBe(true);
        truck.pos.copy(rig.pos); truck.pos.x+=9; truck.mob=0; truck.hp=40; truck.requested=true;
      }
      if (scenario==='indoor' || scenario==='medical') {
        const p=m.player,helper=m.teams[0].find(s=>s.ai)!;
        m.spawn(p,'hq'); helper.cls='medic'; m.spawn(helper,'hq');
        if(scenario==='medical'){
          const van=m.vehicles.find(q=>q.team===0 && q.spec.heal)!;
          p.pos.copy(van.pos); helper.pos.copy(p.pos);
          helper.state='down'; helper.downT=25;
          expect(m.startDrag(p,helper) && m.loadCasualty(p,van)).toBe(true);
        } else {
          const r=m.dyn.indoor.rooms.find(q=>q.gallery)!;
          p.pos.set(r.x-3*Math.sin(r.yaw),r.y+2.88,r.z-3*Math.cos(r.yaw));
          helper.pos.set(r.x-7*Math.sin(r.yaw),r.y,r.z-7*Math.cos(r.yaw));
          p.state='down'; p.downT=25;
        }
      }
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
        vehicleMs:mean(vehicles),navFlushMs:mean(nav),heapDeltaMiB,sections:damage,peakSmoke:peak,peakCrewed:crewed,jobsDone:m.tasks.completed,jobsFailed:m.tasks.failed});
      cleanup(w,m);
    }
  }
  writeFileSync('docs/phase10b/after/simulation.json',JSON.stringify(results,null,2)+'\n');
});
