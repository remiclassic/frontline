import {it,expect} from 'vitest';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {writeFileSync} from 'node:fs';

it('records timed castle rounds without player input',()=>{
  const results=[];
  for(const id of ['oakheart','frostwatch','sunstone']){
    const w=world(id,undefined,true);
    for(const value of [93,124]){
      seed(value);
      const m=match(w,{teamSize:6,mode:'siege',minutes:3,events:false});
      const captures:number[]=[];
      for(let i=0;i<3620 && !m.over;i++){
        m.update(0.05);
        m.objectives.forEach((o,j)=>{if(o.owner===0 && captures[j]==null) captures[j]=Math.round(m.time);});
      }
      expect(sane(m)).toBe(''); expect(m.over).toBe(true);
      results.push({id,seed:value,seconds:Math.round(m.time),winner:m.winner,captures,
        gates:m.dyn.sections.filter(b=>b.kind==='gate' && b.stage===3).length,
        completed:m.tasks.completed,failed:m.tasks.failed,tickets:[...m.tickets]});
      cleanup(w,m);
    }
  }
  writeFileSync('docs/phase8b/siege.json',JSON.stringify(results,null,2)+'\n');
},300000);
