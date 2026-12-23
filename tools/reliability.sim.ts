import {it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {AIBrain} from '../src/sim/AI';
import type {TaskRecord} from '../src/sim/Assignments';

it('autonomous recovery-equipped matches without injected requests, damage or casualties',()=>{
  const dir='docs/reliability10b/'+(process.env.PASS?.match(/^[a-z0-9]+$/)?.[0]??'final');
  mkdirSync(dir,{recursive:true});
  const rows=[],random=Math.random;
  try{
    const seeds=process.env.EXTRA_SEEDS?[419,521,637,809]:[93,124,203,328];
    for(const teamSize of [12,20])for(const value of seeds){
      seed(value);
      const w=world('valley',undefined,true),m=match(w,{events:false,mode:'conquest',teamSize,seed:value,minutes:6,transport:'recovery'});
      const log:(TaskRecord & {loaded:boolean;distance:number;atStation:boolean})[]=[];
      const trips=new Map<number,{x:number;z:number;distance:number;loaded:boolean;atStation:boolean}>();
      // Count each new demand episode once, independently of availability of crews or funding.
      const demand={transport:0,recovery:0},pending=new Set<object>();
      const routes=new Map<number,number[][]>();
      const record=(r:TaskRecord)=>{
        if(r.duty!=='transport'&&r.duty!=='recovery')return;
        const trip=trips.get(r.owner);
        log.push({...r,loaded:trip?.loaded??false,distance:+(trip?.distance??0).toFixed(1),atStation:trip?.atStation??false});
        if(process.env.TRACE && r.outcome!=='complete')Object.assign(log.at(-1)!,{route:routes.get(r.owner)});
        routes.delete(r.owner);
        trips.delete(r.owner);
      };
      m.tasks.report=record;
      m.player.ai=new AIBrain();m.player.isPlayer=false;m.player.respawnT=0.5;m.setCommanding(true);
      for(let i=0;i<361*20&&!m.over;i++){
        m.update(0.05);
        for(const p of m.soldiers){
          if(p.state!=='down'){pending.delete(p);continue;}
          if(!pending.has(p)&&!p.aid&&!p.draggedBy&&!p.reviver&&!p.vehicle){
            demand.transport++;pending.add(p);
          }
        }
        for(const q of m.vehicles){
          if(!q.alive||q.occupied||!m.needsRecovery(q)){pending.delete(q);continue;}
          if(!pending.has(q)&&m.vehicles.some(v=>m.recoverable(v,q))){
            demand.recovery++;pending.add(q);
          }
        }
        for(const [s,j] of m.tasks.jobs){
          if((j.duty!=='transport'&&j.duty!=='recovery')||!s.vehicle)continue;
          const {x,z}=s.vehicle.pos;
          if(process.env.TRACE && i%20===0){
            const points=routes.get(s.id)??[];
            points.push([x,z,j.target.pos.x,j.target.pos.z,s.vehicle.speed,('downT' in j.target?j.target.downT:-1)].map(Math.round));
            routes.set(s.id,points);
          }
          const trip=trips.get(s.id)??{x,z,distance:0,loaded:false,atStation:false};
          if(j.duty==='transport'?('vehicle' in j.target&&j.target.vehicle===s.vehicle):s.vehicle.tow===j.target){
            trip.loaded=true;
            trip.distance+=Math.hypot(x-trip.x,z-trip.z);
          }
          trip.x=x;trip.z=z;
          trip.atStation=trip.loaded&&j.stage==='assist'&&Math.hypot(x-j.destination.x,z-j.destination.z)<(j.duty==='transport'?10:75);
          trips.set(s.id,trip);
        }
      }
      for(const j of m.tasks.jobs.values())record(m.tasks.record(j,m.time));
      for(const key of ['transport','recovery'] as const)expect(log.filter(r=>r.duty===key)).toHaveLength(m.tasks.support[key].attempts);
      rows.push({teamSize,value,over:m.over,reason:m.endReason,time:m.time,demand,support:m.tasks.support,log});
      expect(sane(m)).toBe('');expect(m.over).toBe(true);
      cleanup(w,m);
    }
  }finally{
    Math.random=random;
    writeFileSync(dir+'/dispatch.json',JSON.stringify(rows,null,1)+'\n');
  }
});
