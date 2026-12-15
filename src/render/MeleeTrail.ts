import * as THREE from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { Fighter, MeleeWeapon } from '../sim/Melee';
import { sabreCurve, tipHeight } from './MeleeArt';

const slots=40, lanes=7;
const trailMaterial=new THREE.MeshBasicMaterial({
  transparent:true, vertexColors:true, side:THREE.DoubleSide,
  depthWrite:false, forceSinglePass:true, toneMapped:false,
});
const tint=[new THREE.Color(0x83cbff),new THREE.Color(0xff996f)];
const finisher=new THREE.Color(0xffd355),amber=new THREE.Color(0xff941b);
const frame=new THREE.Matrix4(), turn=new THREE.Quaternion(), point=new THREE.Vector3();
const origin=new THREE.Vector3(), end=new THREE.Vector3();

// Seven stops across the wake: a narrow paired glint on the sabre, a
// single long taper on the sword, a crescent fan and two maul corners.
// Heights and bows are in the mesh's local frame (see MeleeArt).
interface Profile {
  life:number; heel:number; x:number; bow:number; taper:number;
  stops:number[]; alpha:number[];
}
const profiles:Record<MeleeWeapon,Profile>={
  sabre:{life:.126,heel:.625,x:sabreCurve,bow:0,taper:.96,
    stops:[0,.23,.275,.34,.81,.962,1],alpha:[0,.09,.41,.055,.16,.79,0]},
  longsword:{life:.11,heel:.49,x:0,bow:0,taper:1,
    stops:[0,.29,.66,.89,.943,.979,1],alpha:[0,.055,.124,.23,.35,.74,0]},
  axe:{life:.102,heel:.467,x:-.171,bow:-.208,taper:.69,
    stops:[0,.047,.17,.53,.86,.964,1],alpha:[0,.51,.24,.135,.27,.6,0]},
  maul:{life:.087,heel:.831,x:-.254,bow:0,taper:.5,
    stops:[0,.089,.226,.52,.787,.93,1],alpha:[0,.57,.16,.048,.18,.58,0]},
};
const thrust:Profile={life:.081,heel:0,x:0,bow:0,taper:.5,
  stops:[0,.129,.27,.5,.73,.871,1],alpha:[0,.42,.117,.062,.117,.42,0]};

/** Sample the displayed pose in world space. Interpolate rotation before
 * projecting the edge, so a quick sweep stays round at low frame rates.
 * The ribbon is a single mesh and never writes depth over the next actor. */
export class MeleeTrail {
  private readonly samples=Array.from({length:slots},()=>({
    at:new THREE.Vector3(),turn:new THREE.Quaternion(),t:0,speed:0,
  }));
  private readonly xyz=new THREE.BufferAttribute(new Float32Array(slots*lanes*3),3);
  private readonly rgba=new THREE.BufferAttribute(new Float32Array(slots*lanes*4),4);
  private count=0;
  private profile?:Profile;
  private counter=false;
  private returning=false;
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),trailMaterial);

  constructor(){
    this.mesh.visible=false;
    this.mesh.name='Strike trail';
    this.mesh.frustumCulled=false;
    const g=this.mesh.geometry, indices:number[]=[];
    for(let i=0;i<slots-1;i++)for(let j=0;j<lanes-1;j++){
      const k=lanes*i+j;
      indices.push(k,k+1,k+lanes,k+1,k+lanes+1,k+lanes);
    }
    g.setIndex(indices);
    g.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',this.rgba.setUsage(THREE.DynamicDrawUsage));
  }

  private sample(f:Fighter,root:THREE.Group,item:THREE.Mesh,t:number,profile:Profile) {
    turn.copy(root.quaternion).multiply(item.quaternion);
    origin.copy(item.position).applyQuaternion(root.quaternion).add(root.position);
    const last=this.samples[0], dt=t-last.t;
    const x=profiles[f.weapon].x,h=tipHeight[f.weapon];
    const distance=end.set(x,h,0).applyQuaternion(turn).add(origin)
      .distanceTo(point.set(x,h,0).applyQuaternion(last.turn).add(last.at));
    const speed=this.count?smoothstep(.7,profile===thrust?4.2:13,distance/dt):0;
    // Retain real frames at high refresh rates. Fill only the long,
    // visibly angular chords between sparse frames.
    const steps=this.count?Math.min(10,Math.ceil(dt*105)):1;
    for(let i=1;i<=steps;i++){
      const s=this.samples.pop()!;
      this.samples.unshift(s);
      const u=i/steps;
      s.at.lerpVectors(last.at,origin,u);
      s.turn.slerpQuaternions(last.turn,turn,u);
      s.t=i===steps?t:last.t+dt*u;
      s.speed=speed;
      this.count=Math.min(slots,this.count+1);
    }
  }

  step(f:Fighter,root:THREE.Group,item:THREE.Mesh,t:number,clear:boolean,first=false){
    const profile=f.strike==='thrust'?thrust:profiles[f.weapon];
    if(clear||this.profile!==profile||t<this.samples[0].t)this.count=0;
    this.profile=profile;
    // Keep the colour of a completed stroke through its decay even if
    // the next input has already spent the return opportunity.
    if(f.phase==='release'){
      this.counter=f.counter;
      this.returning=f.evadeCounter;
    }
    const life=profile.life*(this.returning?1.48:this.counter?1.23:1);
    while(this.count&&t-this.samples[this.count-1].t>=life)this.count--;
    if(!clear&&f.phase==='release'&&(!this.count||t>this.samples[0].t)
      &&(profile!==thrust||f.progress<=.61))this.sample(f,root,item,t,profile);

    this.mesh.visible=this.count>1;
    if(!this.mesh.visible)return;
    root.updateMatrix();
    frame.copy(root.matrix).invert();
    const color=this.counter?amber:tint[f.team],h=tipHeight[f.weapon];
    const accent=f.combo===3||this.counter;
    const brightness=(first?.58:1)*(this.returning?1.8:accent?1.52:1.14);
    let peak=0;
    for(let i=0;i<this.count;i++){
      const s=this.samples[i], age=(t-s.t)/life;
      // Fade in over the first samples and taper to a point in the air.
      const fade=brightness*(1-age)**(this.counter?1.11:1.5)*s.speed*(i===this.count-1?0:1);
      const width=(1-age*age)*(.42+.58*s.speed);
      const bow=this.returning?.088*Math.sin(Math.PI*age):0;
      peak=Math.max(peak,fade);
      for(let j=0;j<lanes;j++){
        const k=i*lanes+j, u=profile.taper+(profile.stops[j]-profile.taper)*width;
        if(profile===thrust){
          // A short pair of lines behind the point, gone before withdrawal.
          const x=f.weapon==='maul'?0:profiles[f.weapon].x;
          point.set(x,h-.025,(u-.5)*.119);
        }else{
          const y=profile.heel+(h-profile.heel)*u;
          const x=f.weapon==='sabre'?sabreCurve*((y-.113)/(h-.113))**3:
            profile.x+4*u*(1-u)*profile.bow;
          point.set(x,y,0);
        }
        point.applyQuaternion(s.turn).add(s.at);
        // Sweep the inner hem down into a crescent. The luminous edge
        // stays on the sampled metal and the leading cross-section is exact.
        if(profile.alpha[j]<.32)point.y-=bow*(1-u)**2;
        point.applyMatrix4(frame);
        this.xyz.setXYZ(k,point.x,point.y,point.z);
        const alpha=profile.alpha[j], rim=accent&&alpha>.32;
        const shine=this.counter?(rim?.48:.035):rim?.22:alpha>.32?.82:.13;
        const c=rim?finisher:color;
        this.rgba.setXYZW(k,c.r+(1-c.r)*shine,c.g+(1-c.g)*shine,
          c.b+(1-c.b)*shine,Math.min(1,alpha*fade*(this.counter&&!rim?1.66:1)));
      }
    }
    this.mesh.visible=peak>.004;
    this.xyz.needsUpdate=this.rgba.needsUpdate=true;
    this.mesh.geometry.setDrawRange(0,(this.count-1)*(lanes-1)*6);
  }
}
