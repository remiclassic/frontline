import { Vector3 } from 'three/webgpu';
import { clamp, yawTo } from '../core/math';
import { moves, type BeastEncounter } from './BeastEncounter';
import { BOG_RADIUS, ROCK_REACH } from './Valley';
import type { Match } from './Match';

type Point=Pick<Vector3,'x'|'z'>;
const distance=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z);

/** Project onto the finite, locked charge segment. Positive cross is to
 * Thornback's right. Use the same radii and remaining travel as the sim. */
export function laneDistance(p:Point,origin:Point,yaw:number,length:number){
  const x=p.x-origin.x,z=p.z-origin.z,c=Math.cos(yaw),s=Math.sin(yaw);
  const along=-x*s-z*c;
  return Math.hypot(along-clamp(along,0,length),x*c-z*s);
}

export function chargePlan(h:BeastEncounter,p:Point,previous?:Vector3){
  const v=h.valley!,locked=h.state==='windup'||h.state==='attack';
  const yaw=locked?h.yaw:yawTo(p.x-h.pos.x,p.z-h.pos.z);
  const length=moves.charge.length*(h.state==='attack'?1-h.progress:1);
  const danger=locked&&laneDistance(p,h.pos,yaw,length)<moves.charge.radius+.35;
  const mud=!v.wet(h.pos)&&v.bogs.find(q=>laneDistance(q,h.pos,yaw,length)<BOG_RADIUS-.1);
  let best=Infinity,rock:Vector3|undefined,aligned=false;
  for(const q of v.rocks){
    const d=distance(q,h.pos),near=distance(q,p);
    const ahead=(h.pos.x-q.x)*Math.sin(yaw)+(h.pos.z-q.z)*Math.cos(yaw);
    const lined=ahead>0&&laneDistance(q,h.pos,yaw,length)<ROCK_REACH-.12;
    // Prefer an actual interception, otherwise a nearby rock the hunter can
    // reach without running past the boss. Hysteresis keeps the cue steady.
    const score=near+.58*Math.max(0,d-length)-(lined?1000:0)-(q===previous?6:0);
    if(score<best){best=score;rock=q;aligned=lined;}
  }
  return {rock,aligned,danger,mud,locked};
}

export class ThornbackGuide {
  readonly spot=new Vector3();
  readonly weakPoint=new Vector3();
  plate=-1;
  private nextScan=0;
  private sample=new Vector3();
  /** Don't mark a shoulder through a tree or on the far side of the beast. */
  private vulnerability(h:BeastEncounter){
    const m=this.m,p=m.player;
    if(m.time>=this.nextScan){
      this.nextScan=m.time+.12;
      this.plate=-1;
      let best=Infinity;
      for(let i=0;i<3;i++){
        const delta=h.staggerPlate(i,this.sample).sub(p.pos);
        delta.y-=p.eye;
        const length=delta.length();
        const score=length+h.armor[i]*10;
        if(score>=best||length<.1||length>85)continue;
        delta.normalize();
        const r=m.trace(p.team,p.pos.x,p.pos.y+p.eye,p.pos.z,delta.x,delta.y,delta.z,length,null,p);
        if(r.type==='beast'&&r.part===i){best=score;this.plate=i;}
      }
    }
    if(this.plate>=0)h.staggerPlate(this.plate,this.weakPoint);
  }
  rock?:Vector3;
  showSpot=false;
  aligned=false;
  danger=false;
  mud=false;
  private tick=-1;
  constructor(private m:Match){}
  update(){
    const m=this.m,h=m.hunt!;
    if(this.tick===m.time)return;
    this.tick=m.time;
    this.showSpot=this.aligned=this.danger=this.mud=false;
    if(h.state==='stagger'&&h.engaged&&h.hp>0){
      this.vulnerability(h);
      return;
    }
    this.plate=-1;
    if(!h.deflecting||m.player.state!=='alive'||m.over)return;
    const plan=chargePlan(h,m.player.pos,this.rock);
    this.rock=plan.rock;
    this.danger=plan.danger;
    this.mud=!!plan.mud;
    this.aligned=plan.aligned||this.mud;
    if(!plan.rock||this.aligned||plan.locked)return;
    const q=plan.rock;
    const d=distance(q,h.pos);
    // At very close range use the far side, letting the rock take the hit.
    if(!d)return;
    const offset=d>15?8:-6;
    const x=q.x+(h.pos.x-q.x)*offset/d,z=q.z+(h.pos.z-q.z)*offset/d;
    const y=m.terrain.heightAt(x,z);
    this.spot.set(x,y,z);
    this.showSpot=!m.col.resolveCircle({x,z},.5,y,1.9)&&!h.valley!.wet(this.spot);
  }
}
