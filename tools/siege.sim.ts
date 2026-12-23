import {AIBrain} from '../src/sim/AI';
import {it,expect} from 'vitest';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {mkdirSync,writeFileSync} from 'node:fs';

it('records timed castle rounds without player input',()=>{
  const results=[];
  for(const id of ['oakheart','frostwatch','sunstone']){
    const w=world(id,undefined,true);
    for(const value of [93,124,203,411]) for(const team of [0,1]) for(const full of [false,true]) for(const minutes of [3,8]){
      if(value>124 && (!full||minutes===3))continue;
      if(!full && minutes===3 && team===1) continue;
      seed(value);
      const m=match(w,{teamSize:minutes===3?6:12,mode:'siege',minutes,events:false},{team});
      if (full) {
        // Activate the otherwise idle slot. Both squad leaders now follow commander plans.
        m.player.ai=new AIBrain();
        m.player.isPlayer=false;
        m.player.respawnT=0.5;
        m.setCommanding(true);
        for(const s of m.soldiers) {
          expect(s.ai).toBeTruthy();
          s.ai!.aimMul=s.ai!.reactMul=1;
        }
      }
      const captures:number[]=[];
      let peakCrewed=0;
      const corridor=id==='frostwatch'&&value===93&&team===0&&full&&minutes===8;
      const changes:{time:number;partial:boolean;version:number;gate:number;waiting:number;reserved:number}[]=[];
      const gate=m.dyn.sections.find(o=>o.kind==='gate'&&Math.abs(o.x-129)<1);
      let observed=-1;
      for(let i=0;i<minutes*1200+20 && !m.over;i++){
        m.update(0.05);
        if(id==='frostwatch' && full && minutes===8 && value===93 && team===0){
          for(const s of m.soldiers){
            const b=s.ai!;
            if(s.state==='alive'&&!s.vehicle&&b.partial&&!b.mx&&!b.mz&&b.stuckT>0)
              throw Error('Waiting at a closure accrued stuck time');
          }
        }
        if(corridor && m.nav.version!==observed){
          observed=m.nav.version;
          // Administrative probe between AI ticks. Does not consume AI's search budget or random stream.
          const saved=m.nav.lastPartial;
          m.nav.findPath(134,-6,43,43);
          const partial=m.nav.lastPartial;
          m.nav.lastPartial=saved;
          const waiting=m.soldiers.filter(s=>s.ai?.wait==='closure'&&s.state==='alive'&&!s.vehicle&&Math.hypot(s.pos.x-134,s.pos.z+6)<15);
          if(!changes.length||changes.at(-1)!.partial!==partial||changes.at(-1)!.gate!==gate?.stage)
            changes.push({time:+m.time.toFixed(2),partial,version:observed,gate:gate?.stage??-1,waiting:waiting.length,reserved:waiting.filter(s=>m.tasks.jobs.has(s)).length});
        }
        if(i%20===0) peakCrewed=Math.max(peakCrewed,m.vehicles.filter(v=>v.occupied).length);
        m.objectives.forEach((o,j)=>{if(o.owner===0 && captures[j]==null) captures[j]=Math.round(m.time);});
      }
      expect(sane(m)).toBe(''); expect(m.over).toBe(true);
      if(full) expect(m.player.spawnCount).toBeGreaterThan(0);
      // Repeated doorway lease handoffs once blocked the same queue for 32.65 s.
      if(id==='frostwatch'&&value===124&&full&&team===1&&minutes===8){
        expect(m.ai.navigation.longestWait).toBeLessThan(20);
        expect(m.ai.navigation.queueSeconds).toBeLessThan(100);
      }
      results.push({id,full,minutes,team,peakCrewed,navFails:m.ai.navFails,revives:m.soldiers.reduce((n,s)=>n+s.revives,0),seed:value,seconds:Math.round(m.time),winner:m.winner,captures,
        gates:m.dyn.sections.filter(b=>b.kind==='gate' && b.stage===3).length,
        navigation:{...m.ai.navigation,closureSeconds:+m.ai.navigation.closureSeconds.toFixed(2),
          queueSeconds:+m.ai.navigation.queueSeconds.toFixed(2),longestWait:+m.ai.navigation.longestWait.toFixed(2)},
        ...(corridor?{changes}:{}),
        completed:m.tasks.completed,failed:m.tasks.failed,tickets:[...m.tickets]});
      cleanup(w,m);
    }
  }
  mkdirSync("docs/phase10b/after",{recursive:true});
  writeFileSync('docs/phase10b/after/siege.json',JSON.stringify(results,null,2)+'\n');
},300000);
