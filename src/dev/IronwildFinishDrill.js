import {clamp} from '../core/math';

// Keep the target rooted. The fighter takes the last step using the same
// acceleration as ordinary locomotion, then plants during the chamber.
export class FinishDrill{
 constructor(study){
  this.study=study;
  this.clock=0;
  this.frame=-1;
  this.strikes=0;
  study.f.z=1.12;
  study.tick=0;
 }
 get ready(){return this.frame<0&&this.study.f.z<=.38}
 get prompt(){
  if(this.study.done)return 'Settled · R to repeat';
  if(this.frame>=0)return this.study.execution.label;
  return this.ready?'In reach · J to finish':'Advance '+(this.study.f.z-.38).toFixed(2)+' m';
 }
 step(move,press){
  const a=this.study,e=a.execution;
  if(a.done)return;
  if(press&&this.ready)this.frame=0;
  const z=a.f.z;
  const forward=this.frame>=0?clamp(z*2.5,-.18,.56):
   move>0?clamp((z-.065)*2,0,.64):move<0?-clamp((1.65-z)*2,0,.52):0;
  e.step(Math.max(0,this.frame),forward,this.clock++);
  if(this.frame>=0){
   if(this.frame===e.impact)this.strikes++;
   a.tick=++this.frame;
  }
 }
}
