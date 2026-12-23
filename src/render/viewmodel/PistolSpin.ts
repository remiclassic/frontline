import { Euler, MathUtils, Quaternion, Vector3, type Object3D } from 'three/webgpu';

// Unwrapped turns preserve direction through a full revolution. Stops have
// zero angular velocity. Time is a fraction of the normal 2.8 s inspection.
interface Trick {
  beats:[time:number,turns:number][];
  side:number; lift:number; bank:number; tint:number;
}
const tricks:Record<string,Trick>={
  // Single with a quick wind-up, bouncing back into the palm.
  pistol:{beats:[[.24,0],[.292,-.072],[.58,1.03],[.65,1]],side:0,lift:.02,bank:.08,tint:0xffd797},
  // Copperhead unwinds in the opposite direction after the first catch.
  copperhead:{beats:[[.24,0],[.42,-1],[.477,-1],[.69,0]],side:-.049,lift:-.004,bank:-.16,tint:0xff9963},
  silverclaw:{beats:[[.25,0],[.3,.054],[.66,-2]],side:.044,lift:.026,bank:.14,tint:0xc6eaff},
  // Upside-down balance, then finish the turn.
  pebble:{beats:[[.26,0],[.39,.5],[.534,.5],[.665,1]],side:-.03,lift:.04,bank:-.09,tint:0xffe2a9},
  minnow:{beats:[[.24,0],[.344,-.32],[.56,1],[.65,1]],side:.066,lift:-.01,bank:.24,tint:0x91f8e0},
  rosehip:{beats:[[.25,0],[.412,.5],[.495,.5],[.688,-1]],side:-.057,lift:.015,bank:-.25,tint:0xff9eb6},
  brassjack:{beats:[[.25,0],[.36,.115],[.665,-1.048],[.704,-1]],side:.027,lift:-.018,bank:.05,tint:0xffbd58},
  bluejay:{beats:[[.24,0],[.475,1],[.515,1],[.688,2]],side:-.01,lift:.044,bank:.2,tint:0x84ceff},
};

export const spinTint=(id:string)=>tricks[id]?.tint;
const ease=MathUtils.smoothstep, tau=2*Math.PI;
// The distal index joint of the extended grip, expressed in pistol space.
export const pivot=new Vector3(0,-.063+.039*Math.cos(.19)-.054*Math.sin(.19),
  .005-.039*Math.sin(.19)-.054*Math.cos(.19));
const turn=new Quaternion(),angles=new Euler(),target=new Vector3();
const axis=new Vector3(1,0,0);
export class PistolSpin {
  angle=0;
  speed=0;
  spread=0;
  present=0;
  tint=0;
  private horizontal=0;
  private vertical=0;
  private roll=0;
  sample(id:string,t:number,weight:number){
    this.angle=this.speed=this.spread=this.present=0;
    const trick=tricks[id];
    if(!trick||weight<=0||t<=.115||t>=.865)return;
    const beats=trick.beats, end=beats[beats.length-1][0];
    this.tint=trick.tint;
    this.present=weight*ease(t,.127,.24)*(1-ease(t,.72,.85));
    this.spread=weight*ease(t,.127,.235)*(1-ease(t,end+.005,end+.083));
    const swing=ease(t,.22,end), rise=Math.sin(Math.PI*swing);
    const catchBeat=ease(t,end-.026,end+.026)*(1-ease(t,end+.026,end+.106));
    this.horizontal=.047+trick.side*(2*swing-1);
    this.vertical=.018+trick.lift*rise-.046*catchBeat-.022*Math.cos(tau*swing);
    this.roll=trick.bank*(1-2*swing)+.12*catchBeat;
    for(let i=1;i<beats.length;i++){
      const [a,p]=beats[i-1],[b,q]=beats[i];
      if(t<a||t>=b)continue;
      const x=(t-a)/(b-a);
      // A short acceleration, a long coast, and a positive stop.
      const u=x<.2?3.125*x*x:x>.8?1-3.125*(1-x)**2:(x-.1)*1.25;
      const theta=tau*(p+(q-p)*u);
      this.angle=weight>=.999?theta:Math.atan2(Math.sin(theta),Math.cos(theta))*weight;
      this.speed=weight*(q-p)*Math.min(1,x*5,(1-x)*5)/(b-a);
      break;
    }
  }

  // Turn the wrist broadside. The hand stays on this frame while the
  // pistol alone rotates around the finger, never the camera or forearm.
  pose(mount:Object3D){
    const w=this.present;
    if(!w)return;
    mount.position.lerp(target.set(this.horizontal,this.vertical,-.512),w);
    mount.quaternion.slerp(turn.setFromEuler(angles.set(.105,1.24,this.roll,'YXZ')),w);
  }

  rotate(item:Object3D){
    if(!this.angle)return;
    turn.setFromAxisAngle(axis,this.angle);
    target.copy(pivot).applyQuaternion(turn).negate().add(pivot);
    item.position.add(target.multiply(item.scale).applyQuaternion(item.quaternion));
    item.quaternion.multiply(turn);
  }
}
