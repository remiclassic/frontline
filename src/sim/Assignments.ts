import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

export type Duty = 'rescue' | 'recovery';
type Target = Soldier | Vehicle;
export interface Assignment {
  duty:Duty; owner:Soldier; target:Target; squad:number; priority:number;
  destination:{x:number;z:number}; stage:'approach'|'assist'|'return';
  best:number; stalledAt:number; expires:number; start:number; progress:number;
}

/** Match-local reservations, separate from hands-on treatment and vehicle seat ownership. */
export class Assignments {
  readonly jobs=new Map<Soldier,Assignment>();
  private claims=new Map<Target,Assignment>();
  private avoid=new WeakMap<Soldier,{target:Target;until:number}>();
  private previous=new WeakMap<Target,Soldier>();
  completed=0;
  failed=0;
  reassigned=0;

  owner(target:Target) { return this.claims.get(target)?.owner; }

  available(s:Soldier,target:Target,now:number) {
    const held=this.owner(target), retry=this.avoid.get(s);
    return (!held || held===s) && !(retry && retry.target===target && retry.until>now);
  }

  reserve(s:Soldier,target:Target,duty:Duty,priority:number,now:number) {
    const old=this.jobs.get(s);
    if (old?.target===target) return old;
    if (old || !this.available(s,target,now)) return;
    const last=this.previous.get(target);
    if (last && last!==s) this.reassigned++;
    this.previous.set(target,s);
    const job:Assignment={owner:s,squad:s.squad,target,duty,priority,start:now,stage:'approach',
      destination:target.pos,progress:0,best:Infinity,stalledAt:now+6,expires:now+(duty==='rescue'?22:65)};
    this.jobs.set(s,job);
    this.claims.set(target,job);
    return job;
  }

  advance(job:Assignment,stage:Assignment['stage'],destination:Assignment['destination'],now:number) {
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

  release(s:Soldier,now:number,result:'complete'|'cancel'|'failed'='cancel') {
    const job=this.jobs.get(s);
    if (!job) return;
    this.jobs.delete(s); this.claims.delete(job.target);
    if (result==='complete') { this.completed++; this.previous.delete(job.target); }
    if (result==='failed') {
      this.failed++;
      this.avoid.set(s,{target:job.target,until:now+12});
    }
  }
}
