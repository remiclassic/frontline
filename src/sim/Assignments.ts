import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

export type Duty = 'rescue' | 'recovery' | 'supply' | 'fob' | 'transport' | 'engineering';
type Outcome='failed'|'cancel'|'complete'|'active';
export interface TaskRecord {
  duty:Duty; owner:number; target:number; team:number; started:number; seconds:number;
  outcome:Outcome; reason:string; previous?:string; waiting:number; stage:Assignment['stage'];
  access:'unknown'|'partial'|'reached'|'stalled'|'moving'; x:number; z:number;
}
type Target = Soldier | Vehicle;
export interface Assignment {
  duty:Duty; owner:Soldier; target:Target; squad:number; priority:number;
  destination:{x:number;z:number}; stage:'approach'|'assist'|'return';
  best:number; stalledAt:number; expires:number; start:number; progress:number;
  waiting:number; last:number; previous?:string; access:TaskRecord['access'];
  stops?:Set<number>; delivered?:number; fieldCareAt?:number; towBlockedSince?:number;
  indoorStops?:number; outdoorSteps?:number;
}

/** Match-local reservations, separate from hands-on treatment and vehicle seat ownership. */
export class Assignments {
  readonly jobs=new Map<Soldier,Assignment>();
  private claims=new Map<Target,Assignment>();
  private avoid=new WeakMap<Soldier,WeakMap<Target,number>>();
  private previous=new WeakMap<Target,{owner:Soldier;reason:string}>();
  /** Off in normal play. Simulations may opt in to compact final records. */
  report?:(record:TaskRecord)=>void;
  record(job:Assignment,now:number,outcome:Outcome='active',reason='match ended'):TaskRecord{
    return {duty:job.duty,owner:job.owner.id,target:job.target.id,team:job.owner.team,
      started:+job.start.toFixed(2),seconds:+(now-job.start).toFixed(2),stage:job.stage,
      waiting:+job.waiting.toFixed(2),access:job.access,previous:job.previous,outcome,reason,
      x:Math.round(job.destination.x),z:Math.round(job.destination.z)};
  }
  /** Pair found during dispatch scans vs successfully reserved jobs. */
  readonly support={transport:{opportunities:0,attempts:0},recovery:{opportunities:0,attempts:0}};
  completed=0;
  failed=0;
  reassigned=0;

  owner(target:Target) { return this.claims.get(target)?.owner; }

  available(s:Soldier,target:Target,now:number) {
    const held=this.owner(target), retry=this.avoid.get(s);
    return (!held || held===s) && (retry?.get(target)??0)<=now;
  }

  reserve(s:Soldier,target:Target,duty:Duty,priority:number,now:number) {
    const old=this.jobs.get(s);
    if (old?.target===target) return old;
    if (old || !this.available(s,target,now)) return;
    const last=this.previous.get(target);
    if (last && last.owner!==s) this.reassigned++;
    const job:Assignment={owner:s,squad:s.squad,target,duty,priority,start:now,stage:'approach',
      previous:last?.reason,waiting:0,last:now,access:'unknown',
      destination:target.pos,progress:0,best:Infinity,stalledAt:now+6,expires:now+(duty==='rescue'?22:duty==='recovery'?125:180)};
    if(duty==='transport'||duty==='recovery')this.support[duty].attempts++;
    this.jobs.set(s,job);
    this.claims.set(target,job);
    return job;
  }

  advance(job:Assignment,stage:Assignment['stage'],destination:Assignment['destination'],now:number) {
    const b=job.owner.ai,dt=Math.max(0,now-job.last);
    job.last=now;
    const queued=job.duty==='rescue'&&b&&!b.mx&&!b.mz&&(b.partial||b.journey);
    if(queued || job.owner.vehicle?.ai && job.owner.vehicle.ai.wait>now)job.waiting+=dt;
    if(queued && !b!.partial && job.waiting<4)job.stalledAt+=dt;
    job.access=queued&&b!.partial?'partial':stage==='assist'?'reached':'moving';
    if (job.stage!==stage) {
      job.best=Infinity; job.stalledAt=now+7; job.stage=stage;
    }
    job.destination=destination;
    const distance=Math.hypot(job.owner.pos.x-destination.x,job.owner.pos.z-destination.z);
    if (distance<job.best-0.65) {
      job.best=distance;
      job.stalledAt=now+(job.duty==='rescue'?5:11);
    }
    job.progress=stage==='assist'?0.85:stage==='return'?0.75:0.65/(1+distance/10);
    return now<job.expires && now<job.stalledAt;
  }

  release(s:Soldier,now:number,result:'complete'|'cancel'|'failed'='cancel',reason?:string) {
    const job=this.jobs.get(s);
    if (!job) return;
    this.jobs.delete(s); this.claims.delete(job.target);
    reason??=result==='complete'?'finished':result==='failed'?(now>=job.expires?'deadline':'no progress'):s.state!=='alive'?'owner unavailable':'interrupted';
    if(result==='failed'&&now>=job.stalledAt&&job.access!=='partial')job.access='stalled';
    if(result==='complete')job.access='reached';
    else this.previous.set(job.target,{owner:s,reason});
    this.report?.(this.record(job,now,result,reason));
    if (result==='complete') { this.completed++; this.previous.delete(job.target); }
    if (result==='failed')this.failed++;
    // A released cable can leave the disabled vehicle immediately eligible again.
    // Give other crews a chance instead of repeating the same blocked tow every tick.
    const lostTow=job.duty==='recovery'&&reason==='connection lost';
    if (result==='failed'||lostTow) {
      let retries=this.avoid.get(s);
      if(!retries)this.avoid.set(s,retries=new WeakMap());
      retries.set(job.target,now+(lostTow?30:12));
    }
  }
}
