import {yawTo,clamp} from '../core/math';

// Continuous, nonlethal formation drills. The footwork steers each fighter
// back to their side between exchanges without translating a planted rig.
export class FormationDrill{
 constructor(d,index){
  this.d=d;
  this.period=184+index%7*7;
  this.frame=index*37%this.period;
  this.round=index;
  d.match.trainer={plan:(me,foe)=>this.plan(me,foe,true)};
 }
 plan(me,foe,red){
  const t=this.frame,turn=(this.round%2===0)===red;
  const yaw=yawTo(foe.x-me.x,foe.z-me.z),s=Math.sin(yaw),c=Math.cos(yaw);
  const gap=turn&&t<88?.66:.84;
  const x=me.x,z=me.z+(red?gap:-gap);
  const forward=clamp((x*s+z*c)*1.8,-.7,.85);
  const right=clamp((-x*c+z*s)*1.65,-.68,.68);
  const counter=!turn&&t===116;
  const attack=turn&&(t===38||t===68&&this.round%3===0)||counter;
  const strike=counter?'thrust':this.round%4===1?'overhead':'slash';
  const guard=!turn&&this.round%3!==0&&t>=43&&t<82;
  return {yaw,forward,right,guard,side:t===68?-1:1,
   attack:red?(attack?strike:undefined):attack,strike};
 }
 step(){
  const d=this.d;
  // Keep practicing after a successful hit. No stamina or phase reset.
  d.player.hp=d.enemy.hp=100;
  d.step(1/60,this.plan(d.player,d.enemy,false));
  if(++this.frame>=this.period){this.frame=0;this.round++}
 }
}
