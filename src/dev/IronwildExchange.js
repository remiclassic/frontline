import {Euler,Quaternion} from 'three/webgpu';
import {clamp,smoothstep} from '../core/math';

// Seconds, hand withdrawal, lift, shoulder yaw, forward pitch,
// leg compression, rear-leg load, blade elevation, deflection.
// The catch is deliberately shorter than the release of the shoulder.
const rest=[0,0,0,0,0,0,0,0,0];
const endings={
 hit:[rest,[.045,.038,.012,-.065,.022,.07,.09,.09,-.095],[.13,.012,-.024,.086,-.046,.10,-.16,-.075,.09],[.29,...rest.slice(1)]],
 break:[rest,[.052,.021,.014,-.05,.02,.06,.09,.05,-.08],[.16,-.026,-.045,.16,-.064,.15,-.24,-.14,.17],[.37,...rest.slice(1)]],
 block:[rest,[.052,.091,.05,-.21,.065,.17,.31,.31,-.38],[.132,.063,.072,-.13,.042,.12,.25,.24,-.25],[.32,...rest.slice(1)]],
 parry:[rest,[.075,.108,.11,-.31,.126,.13,.38,.45,-.56],[.19,.046,.032,-.17,.046,.16,.21,.16,-.29],[.43,...rest.slice(1)]],
 miss:[rest,[.092,-.018,-.046,.18,-.082,.13,-.23,-.17,.21],[.219,.028,-.033,.053,-.031,.05,-.03,-.056,.08],[.345,...rest.slice(1)]],
 evade:[rest,[.08,-.021,-.035,.14,-.071,.098,-.175,-.12,.16],[.2,.012,-.02,.075,-.018,.04,-.11,-.06,.06],[.34,...rest.slice(1)]],
 wall:[rest,[.04,.105,.031,-.155,.095,.145,.32,.22,-.34],[.125,.07,-.01,-.08,.038,.062,.17,.1,-.19],[.31,...rest.slice(1)]]
};
export class ExchangeMotion{
 constructor(){
  this.euler=new Euler(0,0,0,'YXZ');this.delta=new Quaternion();
  this.values=new Float64Array(9);this.outcome='';this.age=1;
 }
 tick(f,events,dt,active){
  this.age+=dt;
  if(!active||f.execution||!f.hp){
   this.outcome='';this.phase=null;this.speed=0;this.brake=0;return;
  }
  const speed=Math.hypot(f.vx,f.vz);
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
  const lane=(c*f.vx-s*f.vz)/4.8;
  const reversal=Math.max(0,-lane*(this.lane||0));
  this.brake=Math.max((this.brake||0)*Math.exp(-dt*12),Math.min(1,Math.max(0,(this.speed||0)-speed)*.48+reversal));
  this.lane=lane;this.speed=speed;
  if(f.phase==='windup'&&this.phase!=='windup'){
   this.outcome='';this.entrySpeed=speed;this.brake=0;
  }
  if(f.phase==='release'&&this.phase!=='release')this.outcome='';
  const event=events.find(e=>e.source===f.id&&endings[e.kind]);
  if(event)this.start(f,event.kind);
  else if(!this.outcome&&this.phase==='release'&&f.phase==='recover'&&!f.bashing)this.start(f,'miss');
  this.phase=f.phase;
 }
 start(f,kind){
  this.outcome=kind;this.age=0;this.side=f.side;this.strike=f.strike;
 }
 leap(f,request,dt){
  if(request&&f.phase==='windup'&&f.strike==='overhead'&&!f.bashing)this.airborne=true;
  if(!this.airborne)return;
  const wind=f.phase==='windup';
  if((wind||f.phase==='release')&&!f.execution&&f.hp){
   const t=wind?f.progress*.53:.53+.47*f.progress;
   const u=clamp((t-.26)/.61,0,1);
   // Ballistic hips, leading knee then trailing heel. The feet land
   // ahead of the end of release to accept the recovery pose.
   this.height=.265*4*u*(1-u);
   this.tuck=Math.sin(Math.PI*u);
   this.sink=smoothstep(.73,.91,t)*(1-smoothstep(.91,1,t));
   if(!wind&&t>.99)this.airborne=false;
  }else{
   const scale=Math.exp(-dt*19);
   this.height*=scale;this.tuck*=scale;this.sink=0;
   if(this.height<.002||f.execution||!f.hp){
    this.height=this.tuck=0;this.airborne=false;
   }
  }
 }
 articulate(r){
  if(!this.height)return;
  r.root.position.y+=this.height;
  r.shadow.position.y=.011-r.root.position.y;
  for(const i of [0,1]){
   const lead=i===0;
   r.legU[i].rotateX((lead?.67:.22)*this.tuck);
   r.legL[i].rotateX(-(lead?.61:.82)*this.tuck);
   r.boot[i].rotateX(.21*this.tuck);
  }
  r.root.updateMatrixWorld(true);
 }
 apply(p,f,progress){
  this.values.fill(0);
  if(!this.phase||f.execution||!f.hp||f.span>=1&&f.phase==='stagger')return;
  const high=f.strike==='overhead',thrust=f.strike==='thrust';
  const idle=f.phase==='guard'||f.phase==='idle';
  if(idle){
   const tired=smoothstep(32,100,100-f.stamina);
   p.load+=.19*this.brake+.11*tired;
   p.weight+=.17*this.brake;
   p.lean-=.09*tired;
   p.grip.y-=.052*tired;
   p.bank-=.056*this.lane;
   if(this.charge){
    const hold=smoothstep(0,.55,this.charge);
    p.twist-=.51*hold;p.weight+=.86*hold;p.load+=.18*hold;
    p.grip.y+=.31*hold;p.grip.z+=.12*hold;
    p.aim.premultiply(this.delta.setFromEuler(this.euler.set(.56*hold,-.68*hold,.14*hold)));
   }
  }
  if(f.phase==='windup'&&!f.bashing){
   const coil=Math.sin(Math.PI*progress)**2;
   const drive=clamp((this.entrySpeed||0)/4.5,0,1);
   p.load+=coil*(.14*drive+(high?.13:.04));
   p.weight+=coil*(thrust?.24:.14);
   p.lean-=drive*.094*coil;
   p.grip.z+=coil*(thrust?.067:.028);
   p.grip.y+=coil*(high?.06:-.017);
  }
  if(this.airborne){
   p.load+=.3*this.sink+.23*(f.phase==='windup'?1-this.tuck:0);
   p.lean-=.125*this.sink;
   p.cover+=.28*this.tuck;
  }
  const hurt=f.impact;
  if(hurt&&hurt.age<.32&&['hit','bash','break','block','parry'].includes(hurt.kind)){
   const beat=smoothstep(0,.065,hurt.age)*(1-smoothstep(.08,.32,hurt.age))*hurt.strength;
   const side=clamp(hurt.side*.66-hurt.right,-1,1);
   p.bank+=.115*side*beat;
   p.twist+=.13*side*beat;
   p.lean+=beat*(hurt.strike==='overhead'?-.112:.094);
   p.load+=beat*(hurt.strike==='overhead'?.22:.12);
   p.weight+=.21*beat;
  }
  const keys=endings[this.outcome];
  if(!keys||this.age>=keys.at(-1)[0]||f.bashing||f.phase==='dodge')return;
  let i=1;
  while(keys[i][0]<this.age)i++;
  const a=keys[i-1],b=keys[i],u=smoothstep(a[0],b[0],this.age);
  const v=this.values;
  for(let k=1;k<9;k++)v[k]=(a[k]+(b[k]-a[k])*u)*(this.strike==='thrust'?.73:1);
  p.grip.z+=v[1];p.grip.y+=v[2];p.twist+=v[3]*this.side;
  p.lean+=v[4];p.load+=v[5];p.weight+=v[6];
  p.aim.premultiply(this.delta.setFromEuler(this.euler.set(v[7],v[8]*this.side,0)));
 }
}
