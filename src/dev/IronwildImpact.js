import {shieldRim} from './IronwildRival';
import * as T from 'three/webgpu';

// One cue per resolved contact. Never infer hits from blade overlap or KO.
export function cueFor(d,e){
 if(!['swing','hit','block','break','parry'].includes(e.kind))return;
 const local=e.source===d.player.id;
 const f=local?d.player:d.enemy,from=local?d.hero:d.rival,to=local?d.rival:d.hero;
 const heavy=f.combo===3&&!f.bashing;
 const kind=e.kind==='hit'?(heavy?'finish':f.bashing?'bash':'hit'):e.kind;
 const side=f.side*(local?1:-1);
 if(kind!=='swing'){
  const parry=kind==='parry',guard=kind==='block'||parry;
  const receiver=to.response,arm=from.response;
  const force=kind==='finish'?1.7:kind==='break'?1.4:guard?.55:1;
  receiver.knees.kick(.17*force);
  receiver.bend.kick(.105*force);
  receiver.twist.kick(f.side*.105*force);
  receiver.neck.kick(.075*force);
  receiver.wrist.kick(guard?.38:.12);
  arm.wrist.kick(parry?.68:guard?.34:.14);
  if(parry){arm.bend.kick(.19);arm.twist.kick(-f.side*.27)}
 }
 return {kind,heavy,side,from,to,x:e.x,z:e.z};
}

export class DuelSound{
 init(ctx){
  this.ctx=ctx;
  this.bus=ctx.createDynamicsCompressor();
  this.bus.threshold.value=-14;
  this.bus.connect(ctx.destination);
  this.noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.3),ctx.sampleRate);
  const samples=this.noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 unlock(){
  if(!window.AudioContext)return;
  if(!this.ctx)this.init(new AudioContext());
  if(this.ctx.state==='suspended')this.ctx.resume();
 }
 play({kind,heavy,take},time=this.ctx?.currentTime){
  const c=this.ctx;
  if(!c)return;
  const voice=(hz,end,duration,volume,noise=false,delay=0)=>{
   const t=time+delay,g=c.createGain();
   const src=noise?c.createBufferSource():c.createOscillator();
   let tone=src;
   if(noise){
    src.buffer=this.noise;tone=c.createBiquadFilter();tone.type='bandpass';
    src.connect(tone);
   }
   tone.frequency.setValueAtTime(hz,t);
   tone.frequency.exponentialRampToValueAtTime(end,t+duration);
   g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(volume,t+(kind==='swing'?.048:.003));
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   tone.connect(g).connect(this.bus);src.start(t);src.stop(t+duration);
  };
  if(take){
   const tone=[0,810,1280,550][take];
   if(kind==='land'||(kind==='finish'&&take===3)){
    voice(129,38,.46,.54);
    voice(740,100,.29,.69,true);
    voice(3100,470,.16,.17,true,.065);
    return;
   }
   if(kind==='swing'){
    voice(tone*2,125,.28,.42,true);
    voice(220,60,.27,.12,false,.032);
    return;
   }
   voice(138,41,.45,.45);
   voice(tone,tone*.89,.56,.12,false,.013);
   voice(tone*2.37,tone*2.25,.37,.062,false,.025);
   voice(5200,380,.23,.56,true);
   voice(89,36,.48,.36,false,.054);
   return;
  }
  if(kind==='swing')return voice(heavy?1800:3400,240,heavy?.29:.19,.34,true);
  const finish=kind==='finish'||kind==='break',parry=kind==='parry',block=kind==='block'||kind==='bash';
  voice(215,finish?39:68,finish?.38:.19,parry?.16:.44);
  voice(parry?7200:4200,550,.16,.64,true);
  if(finish){voice(96,44,.39,.46,false,.038);voice(1200,170,.27,.53,true,.032)}
  const pitch=parry?1540:block?636:1070;
  for(const ratio of [1,1.53,2.37]){
   voice(pitch*ratio,pitch*ratio*.98,(parry?.86:block?.31:finish?.46:.16)/ratio,(parry?.126:.078)/ratio);
  }
 }
}

const up=new T.Vector3(0,1,0);
export class DuelEffects{
 constructor(scene){
  this.sound=new DuelSound();
  this.pool=Array.from({length:64},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}));
  this.mesh=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({toneMapped:false}),this.pool.length);
  this.mesh.frustumCulled=false;
  this.mesh.setColorAt(0,new T.Color());
  this.tmp=new T.Object3D();this.color=new T.Color();
  this.light=new T.PointLight(0xffc765,0,1.8);
  scene.add(this.mesh,this.light);this.reset();
 }
 reset(){
  this.age=0;this.index=this.mesh.count=this.power=this.light.intensity=0;
  for(const s of this.pool)s.life=0;
 }
 burst({kind,side,from,to,x,z,take,contactPoint}){
  const parry=kind==='parry',guard=parry||kind==='block'||kind==='break';
  const dust=kind==='land'||(take===3&&kind==='finish');
  const big=kind==='finish'||kind==='break'||kind==='drive';
  this.power=big?1:parry?.77:guard?.38:.53;
  if(take)this.power=dust?.82:1.26;
  this.age=0;this.side=side;
  const point=new T.Vector3(x,1.06,z);
  if(kind==='wall')point.copy(contactPoint);
  else if(take){
   to.spine.getWorldPosition(point);
   point.lerp(to.head.getWorldPosition(new T.Vector3()),kind==='drive'?.32:.62);
   if(dust){
    to.hips.getWorldPosition(point);
    point.y=kind==='land'?.05:Math.max(.06,point.y-.22);
   }
  }else if(guard&&to.shield.visible)to.shield.localToWorld(shieldRim(point,to.offhand,-side));
  else if(guard)to.weapon.localToWorld(point.set(0,.43,0));
  else if(kind==='bash')from.shield.localToWorld(point.set(0,0,-.12));
  else{
   const blade=new T.Line3(from.weapon.localToWorld(new T.Vector3(0,.17,0)),
    from.weapon.localToWorld(new T.Vector3(.1,1,0)));
   const edge=blade.closestPointToPoint(point,true,new T.Vector3());
   point.y=T.MathUtils.clamp(edge.y,.8,1.36);
   point.x=T.MathUtils.lerp(point.x,to.root.position.x,.28);
   point.z=T.MathUtils.lerp(point.z,to.root.position.z,.28);
   point.lerp(edge,.14);
  }
  if(contactPoint)point.copy(contactPoint);
  this.light.position.copy(point);this.light.color.set(parry?0x83dfff:0xffb54e);
  this.light.intensity=dust?.3:take?5:3*this.power;
  const count=take?(dust?19:48):big?34:parry?30:guard?22:14;
  for(let i=0;i<count;i++){
   const s=this.pool[this.index++%this.pool.length];
   s.p.copy(point);
   s.v.randomDirection().multiplyScalar((1+Math.random()*3)*(big?1.38:1));
   s.dust=dust;
   if(take){
    const angle=i*2.39996,speed=1.2+(i%9)*.48;
    s.v.set(Math.cos(angle),.6+Math.sin(i*4.2),Math.sin(angle)).multiplyScalar(speed);
    if(dust){s.v.multiplyScalar(.58);s.v.y=1+i%5*.28}
    else if(take===2)s.v.x+=side*1.55;
   }else s.v.y+=parry?2:1;
   s.life=s.duration=(.09+Math.random()*.18)*(big?1.38:1);
   if(take)s.life=s.duration=.12+.024*(i%11);
   s.tint=dust?(i%2?0xbda37a:0x897054):i%3===0?0xfffbe0:parry?0x63e6ff:i%2?0xff9224:0xffdc63;
  }
 }
 step(dt,cues,audio){
  this.age+=dt;this.light.intensity*=Math.exp(-36*dt);
  for(const cue of cues){
   if(audio)this.sound.play(cue);
   if(cue.kind!=='swing')this.burst(cue);
  }
  const m=this.mesh,o=this.tmp;
  m.count=0;
  for(const s of this.pool){
   if((s.life-=dt)<=0)continue;
   s.v.multiplyScalar(Math.exp(-4*dt));s.v.y-=10*dt;
   s.p.addScaledVector(s.v,dt);
   if(s.p.y<0){s.life=0;continue}
   o.position.copy(s.p);o.quaternion.setFromUnitVectors(up,o.up.copy(s.v).normalize());
   const r=.019*Math.sqrt(s.life/s.duration);
   if(s.dust)o.scale.setScalar(r*1.8);else o.scale.set(r,r*(2+s.v.length()),r);o.updateMatrix();
   m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,this.color.set(s.tint));
  }
  if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 camera(cam){
  if(!this.power||this.age>.45)return;
  const a=this.age,k=this.power*Math.exp(-13*a)*Math.cos(37*a);
  cam.translateZ(.068*k);cam.translateY(.024*k);
  cam.translateX(.026*k*this.side);cam.rotateZ(.008*k*this.side);
 }
}
