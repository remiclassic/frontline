import {Vector3} from 'three/webgpu';
import {smoothstep} from '../core/math';

const beat=(t,at)=>Math.max(0,t-at)*Math.exp(-Math.max(0,t-at)*.63)*1.71;
export function reaction(r,pair){
 const t=pair.frame,take=Number(pair.attack.slice(-1));
 const shock=beat(t,pair.impact),lag=beat(t,pair.impact+1);
 const ground=beat(t,[0,59,40,32][take]);
 r.spine.rotateX((take===3?-.12:.16)*shock);
 r.spine.rotateY((take===2?-.21:.14)*shock);
 r.head.rotateX(.19*lag);
 r.head.rotateZ((take===2?.16:-.12)*lag);
 // The otter lands across the shoulder. Keep the pelvis weighted.
 const landing=take===2&&r.character==='otter'&&!r.protector.legacy;
 r.hips.position.y+=ground*(landing?.012:.045);
}
export function accents(d,pair){
 const take=Number(pair.attack.slice(-1)),local=pair.source===d.player;
 const from=local?d.hero:d.rival,to=local?d.rival:d.hero;
 if(d.lastPair!==pair){d.lastPair=pair;d.lastFrame=-1}
 for(const cue of d.cues){
  if(cue.kind==='finish'||cue.kind==='swing'){
   cue.take=take;cue.heavy=true;
  }
 }
 const markers=[[[59,'land']],[[40,'land']],[[32,'land'],[50,'swing'],[59,'drive']]][take-1];
 for(const [at,kind] of markers){
  if(d.lastFrame<at&&pair.frame>=at)d.cues.push({kind,from,to,take,side:local?1:-1,heavy:true});
 }
 const touch=d.fit?.pair===pair?d.fit.surface?.touch:null;
 if(touch)for(const cue of d.cues){
  if(cue.kind==='drive'||(cue.kind==='finish'&&take!==3))cue.contactPoint=touch;
 }
 d.lastFrame=pair.frame;
}

// Camera motion is sampled from the shared clip clock, including seeks.
export function direct(cam,pair,d){
 const t=pair.frame,take=Number(pair.attack.slice(-1));
 const a=pair.source===d.player?d.hero:d.rival,b=a===d.hero?d.rival:d.hero;
 const push=smoothstep(0,pair.impact,t),out=smoothstep(pair.impact+3,pair.end,t);
 const low=take===3?smoothstep(34,58,t)*(1-smoothstep(90,115,t)):0;
 const angle=pair.yaw+([0,1.21,1.98,1.35][take])+(take===2?-.65:.56)*push+.35*out;
 const focus=new Vector3().lerpVectors(a.root.position,b.root.position,.52);
 focus.y=1.02-.37*out-.45*low+(take===3?.26*beat(t,20):0);
 const dist=4.05-.85*push+.76*out-.58*low+.38*Math.max(0,d.distance-1.4);
 const pos=new Vector3(Math.sin(angle)*dist,(take===2?.87:.29)+.74*out+.43*low,Math.cos(angle)*dist).add(focus);
 const w=smoothstep(0,10,t)*(1-smoothstep(pair.end-12,pair.end,t));
 const original=cam.quaternion.clone();
 cam.position.lerp(pos,w);
 cam.lookAt(focus);cam.quaternion.slerp(original,1-w);
 cam.rotateZ(.027*w*Math.sin(Math.PI*push));
}
