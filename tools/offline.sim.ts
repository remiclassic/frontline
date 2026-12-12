import {it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {MODE_IDS} from '../src/config';
import {AIBrain} from '../src/sim/AI';
import type {TaskRecord} from '../src/sim/Assignments';
import {BATTLEGROUPS,BATTLEGROUP_IDS} from '../src/sim/Battlegroups';

it('plays the offline rotation with two autonomous teams',()=>{
  const results=[],original=Math.random;
  const dir='docs/reliability10b/'+(process.env.PASS?.match(/^[a-z0-9]+$/)?.[0]??'final');
  mkdirSync(dir,{recursive:true});
  let rotation=0;
  try {
    for(const mode of MODE_IDS)for(const map of mode==='siege'?['oakheart','frostwatch','sunstone']:['valley']){
      for(const baselineSeed of mode==='survival'?[93,124,203]:[93,124]){
        const value=process.env.EXTRA_SEEDS?baselineSeed+326:baselineSeed;
        seed(value);
        const w=world(map,undefined,true);
        const minutes=mode==='siege'?8:5,teamSize=mode==='siege'?12:6;
        const group=baselineSeed===203?'rangers':BATTLEGROUP_IDS[rotation++%BATTLEGROUP_IDS.length];
        // Preserve the original 124 fallback case and also cover the signature group.
        const faction=mode==='survival'&&baselineSeed===124?'nwc':BATTLEGROUPS[group].faction??'nwc';
        const m=match(w,{factions:[faction,faction==='mdp'?'nwc':'mdp'],mode,minutes,teamSize,seed:value,events:false,waves:15,
          battlegroups:[group,'combined'],hazards:mode==='siege',vehicles:mode!=='skirmish'});
        const tasks:TaskRecord[]=[];
        const stalled:object[]=[],traces=new Map<number,{pulled:number;treated:number;blocked:number;perched:number;z:number;x:number;travel:number}>();
        const details=new Map<number,string[]>();
        const observe=()=>{
          for(const [s,j] of m.tasks.jobs){
            const entry=traces.get(s.id)??{pulled:0,treated:0,blocked:0,perched:0,z:s.pos.z,x:s.pos.x,travel:0};
            if(s.dragging)entry.pulled++;
            if(s.ai?.lad)entry.perched++;
            if(j.duty==='rescue'&&'reviver' in j.target){
              if(j.target.reviver===s)entry.treated++;
              if(s.pos.distanceTo(j.target.pos)<=3&&!m.canReachPatient(s,j.target))entry.blocked++;
            }
            entry.travel+=Math.hypot(s.pos.x-entry.x,s.pos.z-entry.z);
            entry.x=s.pos.x;entry.z=s.pos.z;
            traces.set(s.id,entry);
            if(process.env.TRACE){
              const b=s.ai!,a=s.vehicle?.ai??b,p=b.journey?.stops[b.journey.index];
              const logs=details.get(s.id)??[];
              const next=[s.pos.x,s.pos.y,s.pos.z,a.path[a.pi],a.path[a.pi+1],p?.x,p?.z,b.journey?.index,b.mx,b.mz].map(x=>Math.round(x??-999)).join(',');
              if(logs.at(-1)!==next)logs.push(next);
              details.set(s.id,logs);
            }
          }
        };
        m.tasks.report=r=>{
          tasks.push(r);
          const trace=traces.get(r.owner);traces.delete(r.owner);
          const detail=details.get(r.owner);details.delete(r.owner);
          if(r.outcome==='failed'){
            const s=m.soldiers.find(s=>s.id===r.owner)!,b=s.ai!;
            const target=r.duty==='rescue'||r.duty==='transport'?m.soldiers.find(q=>q.id===r.target):m.vehicles.find(v=>v.id===r.target);
            const d=target?s.pos.distanceTo(target.pos):Infinity;
            stalled.push({agent:s.id,target:r.target,duty:r.duty,start:r.started,stage:r.stage,
              detail,dist:+d.toFixed(1),idle:b.mx===0&&b.mz===0,stuck:b.stuck,partial:b.partial,
              queued:b.queuedFor,inside:!!b.journey,ladder:!!b.lad,side:b.sideT>m.time,
              near:s.pos.toArray().map(Math.round),goal:target?.pos.toArray().map(Math.round),
              inVehicle:!!s.vehicle,carrying:s.carrying,reason:r.reason,previous:r.previous,
              trace:trace&&{pulled:trace.pulled,treated:trace.treated,blocked:trace.blocked,perched:trace.perched,travel:+trace.travel.toFixed(1)}});
          }
        };
        m.player.ai=new AIBrain();m.player.isPlayer=false;m.player.respawnT=0.5;m.setCommanding(true);
        for(const s of m.soldiers)s.ai!.aimMul=s.ai!.reactMul=1;
        const captures:number[]=[],start=performance.now(),heap=process.memoryUsage().heapUsed;
        let vehicleSeconds=0,objectiveSeconds=0,stuckSeconds=0,peakCrewed=0;
        const end=mode==='survival'?1200:minutes*60+1;
        for(let i=0;i<end*20&&!m.over;i++){
          m.update(0.05);
          if(i%4===0)observe();
          if(i%20!==0)continue;
          const crew=m.vehicles.filter(v=>v.occupied).length;
          peakCrewed=Math.max(peakCrewed,crew);vehicleSeconds+=crew;
          for(const s of m.soldiers)if(s.state==='alive'&&!s.vehicle&&s.ai?.stuck)stuckSeconds++;
          m.objectives.forEach((o,j)=>{
            objectiveSeconds+=o.n[0]+o.n[1];
            if(o.owner===0&&captures[j]==null)captures[j]=Math.round(m.time);
          });
        }
        expect(sane(m)).toBe('');
        for(const job of m.tasks.jobs.values()) tasks.push(m.tasks.record(job,m.time));
        expect(tasks.filter(j=>j.outcome==='complete')).toHaveLength(m.tasks.completed);
        const sum=(k:'revives'|'logistics'|'built'|'captures')=>m.soldiers.reduce((n,s)=>n+s[k],0);
        results.push({mode,map,seed:value,group:m.bgs[0].id,convoyPct:m.convoy?Math.round(100*m.convoy.dist/m.convoy.total):undefined,wave:m.survival?.wave,teamSize,over:m.over,seconds:Math.round(m.time),winner:m.winner,
          reason:m.endReason,captures,changes:sum('captures'),navFails:m.ai.navFails,stuckSeconds,objectiveSeconds,
          vehicleSeconds,peakCrewed,revives:sum('revives'),logistics:sum('logistics'),built:sum('built'),
          completed:m.tasks.completed,failed:m.tasks.failed,reassigned:m.tasks.reassigned,support:m.tasks.support,tasks,stalled,
          gates:m.dyn.sections.filter(p=>p.kind==='gate'&&p.stage===3).length,
          elapsedMs:Math.round(performance.now()-start),heapDeltaMiB:+((process.memoryUsage().heapUsed-heap)/1048576).toFixed(2)});
        cleanup(w,m);
      }
    }
  }finally{
    Math.random=original;
    writeFileSync(dir+'/matches.json',JSON.stringify(results,null,1)+'\n');
  }
  expect(results.filter(r=>r.mode!=='sandbox'&&!r.over).map(r=>r.mode)).toEqual([]);
},600000);
