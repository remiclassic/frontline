import {it,expect} from 'vitest';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {writeFileSync} from 'node:fs';

it('records timed castle rounds without player input',()=>{
  const results=[];
  for(const id of ['oakheart','frostwatch','sunstone']){
    const w=world(id,undefined,true);
    for(const value of [93,124]) for(const team of [0,1]) for(const minutes of [3,8]){
      if(minutes===3 && team===1) continue;
      seed(value);
      const m=match(w,{teamSize:minutes===3?6:12,mode:'siege',minutes,events:false},{team});
      const captures:number[]=[];
      let peakCrewed=0;
      for(let i=0;i<minutes*1200+20 && !m.over;i++){
        m.update(0.05);
        if(i%20===0) peakCrewed=Math.max(peakCrewed,m.vehicles.filter(v=>v.occupied).length);
        m.objectives.forEach((o,j)=>{if(o.owner===0 && captures[j]==null) captures[j]=Math.round(m.time);});
      }
      expect(sane(m)).toBe(''); expect(m.over).toBe(true);
      results.push({id,minutes,team,peakCrewed,navFails:m.ai.navFails,revives:m.soldiers.reduce((n,s)=>n+s.revives,0),seed:value,seconds:Math.round(m.time),winner:m.winner,captures,
        gates:m.dyn.sections.filter(b=>b.kind==='gate' && b.stage===3).length,
        completed:m.tasks.completed,failed:m.tasks.failed,tickets:[...m.tickets]});
      cleanup(w,m);
    }
  }
  writeFileSync('docs/phase8b/siege-current.json',JSON.stringify(results,null,2)+'\n');
},300000);
