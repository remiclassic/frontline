import {jobs,complete} from '../../src/sim/FieldJobs';
import {occupied,type LiveAction} from '../../src/sim/LiveAction';
import {lengthOf} from '../../src/watch/FieldKit';
import type {Match} from '../../src/sim/Match';
import type {Soldier} from '../../src/sim/Soldier';

export class ActionSession {
  private ready:Record<string,number>={};
  private current?:{job:number;index:number;age:number;x:number;z:number;spawn:number};
  private notice='';
  private until=0;
  step(m:Match,s:Soldier,request:number,blocked:boolean){
    const a=this.current;
    const say=(text:string)=>{this.notice=text;this.until=m.time+3.5;};
    if(request===-1||blocked||occupied(s)||a&&(a.spawn!==s.spawnCount||Math.hypot(s.pos.x-a.x,s.pos.z-a.z)>.35)){
      if(a||request>0)say(a?'Stopped':'Stand still on foot to start');
      this.current=s.duty=undefined;
      return;
    }
    if(!a){
      if(!Number.isInteger(request)||request<=0||request>32+jobs.length)return;
      const job=request-(request>32?33:1),j=jobs[job];
      if(!j)return;
      const left=Math.ceil((this.ready[j.effect]??0)-m.time);
      if(left>0){say('Ready in '+left+' s');return;}
      this.current={job,index:0,age:0,x:s.pos.x,z:s.pos.z,spawn:s.spawnCount};
      s.duty={key:j.moves[0],variant:request>32?'F':'M',progress:0,native:false};
      this.until=0;
      return;
    }
    const d=s.duty;
    if(!d){this.current=undefined;return;}
    const duration=lengthOf(d.key),j=jobs[a.job];
    a.age+=1/30;
    d.progress=a.age/duration;
    if(d.progress<1)return;
    a.age-=duration;
    if(++a.index<j.moves.length){d.key=j.moves[a.index];d.progress=0;return;}
    this.current=s.duty=undefined;
    this.ready[j.effect]=m.time+(['cache','supply'].includes(j.effect)?55:20);
    say(complete(m,s,j.effect));
  }
  view(s:Soldier,time:number,remoteUsing:boolean):LiveAction{
    const {wardPoints,wardUntil,swordStep,swordId,vaulting,vaultPhase,climbing,throwAt,impactAt,impactX,impactZ,blast,aimWeight}=s;
    const {slide,slidePhase,roll,rollPhase,combatDive,divePhase,mode,travelSide,travelForward,dodge,dodgePhase,dodgeSide,dodgeForward,wallRun,wallSide,wallForward,wallPhase,wallKick,scramble,scramblePhase,ledgeHeight,onWall,dive,kick,chainJump}=s.gait;
    return {remoteUsing,winded:s.winded,suppress:s.suppress,taggedFor:s.taggedFor,swimming:s.swimming,inspectAt:s.inspectAt,
      wounds:s.wounds,hpLost:Math.round(s.hpLost*100)/100,
      duty:s.duty,job:this.current?.job,index:this.current?.index,ready:this.ready,notice:this.until>time?this.notice:undefined,
      wardPoints,wardUntil,swordStep,swordId,vaulting,vaultPhase,climbing,throwAt,impactAt,impactX,impactZ,blast,aimWeight,
      gait:{slide,slidePhase,roll,rollPhase,combatDive,divePhase,mode,travelSide,travelForward,dodge,dodgePhase,dodgeSide,dodgeForward,wallRun,wallSide,wallForward,wallPhase,wallKick,scramble,scramblePhase,ledgeHeight,onWall,dive,kick,chainJump}};
  }
}
