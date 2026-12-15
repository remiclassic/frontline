import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { angleDiff, clamp, lerp, smoothstep } from '../core/math';
import { slashArc, type Fighter, type MeleePhase } from '../sim/Melee';
import { lowerGrip, sabreCurve, tipHeight } from './MeleeArt';

const angles=new Euler(0,0,0,'YXZ'), roll=new Quaternion(), up=new Vector3(0,1,0);
const tip=new Vector3();

/** Place the main glove relative to the moving shoulder line. Blade
 * orientation is expressed in the actor's frame, independent of the chest
 * turn. This keeps the game arc fixed even through a full shoulder swing. */
class Pose {
  readonly grip=new Vector3();
  readonly aim=new Quaternion();
  twist=0;
  lean=0;
  bank=0;
  load=0;
  set(x:number,y:number,z:number,azimuth:number,elevation:number,edge:number,
      twist:number,lean:number,bank:number,load:number) {
    this.grip.set(x,y,z);
    this.aim.setFromEuler(angles.set(elevation-Math.PI/2,-azimuth,0))
      .multiply(roll.setFromAxisAngle(up,edge));
    this.twist=twist;
    this.lean=lean;
    this.bank=bank;
    this.load=load;
  }
  towards(p:Pose,t:number) {
    this.grip.lerp(p.grip,t);
    this.aim.slerp(p.aim,t);
    this.twist=lerp(this.twist,p.twist,t);
    this.lean=lerp(this.lean,p.lean,t);
    this.bank=lerp(this.bank,p.bank,t);
    this.load=lerp(this.load,p.load,t);
  }
}

export class MeleeMotion extends Pose {
  private readonly from=new Pose();
  private readonly rest=new Pose();
  private phase?:MeleePhase;
  private progress=0;

  /** The release is phase-locked to Fighter.contacts. Charge, checks and
   * recovery can be interrupted, so start each from the *displayed* pose. */
  sample(f:Fighter,t:number,preview:boolean,reduced:boolean,reset:boolean,p=f.progress){
    this.progress=p;
    const two=!!lowerGrip(f.weapon), heavy=f.weapon==='maul'||f.weapon==='axe';
    const breath=reduced?0:Math.sin(t*2.4+f.id);
    const tired=(1-f.stamina/100)**2;
    const changed=f.phase!==this.phase||reset;
    if(changed)this.from.towards(this,1);
    this.rest.set(two?.131:.256,-.123-.054*tired+.013*breath,-.414,
      heavy?.74:.59,(heavy?1.07:.876)+.034*breath-.18*tired,-.35,
      -.12,-.035,-.012,.24);
    if(preview){
      this.set(two?.246:.319,-.078+.015*breath,-.338,1.3,
        1.028+.023*breath,1.03,-.112,.02,-.057,.032);
      this.phase=undefined;
      return;
    }
    if(!this.phase||reset)this.from.towards(this.rest,1);
    this.phase=f.phase;
    switch(f.phase){
      case 'release':
        this.strike(f,p,two,heavy);
        break;
      case 'windup':
        this.strike(f,0,two,heavy);
        this.towards(this.from,1-smoothstep(0,.93,p));
        // A little overshoot in the shoulders before the forward transfer.
        this.lean+=.05*Math.sin(Math.PI*p);
        break;
      case 'guard': {
        const catchBeat=f.riposte>0?smoothstep(.31,.5,f.riposte):0;
        this.set(.257,.007+.039*catchBeat,-.464+.08*catchBeat,
          -1.375,.28+.25*catchBeat,-.62,.15,.012+.063*catchBeat,.058,.44);
        this.towards(this.from,1-smoothstep(0,.77,p));
        break;
      }
      case 'stagger':
        this.set(two?.159:.37,-.034,-.347,1.16,1.05,.54,-.32,.36,.135,.53);
        this.towards(this.from,1-smoothstep(0,.29,p));
        this.towards(this.rest,smoothstep(.29,1,p));
        break;
      case 'dodge':
        this.set(two?.076:.193,-.205,-.36,-.61,.652,-.4,.24,-.098,.027,.16);
        this.towards(this.from,1-smoothstep(0,.34,p));
        this.towards(this.rest,smoothstep(.54,1,p));
        break;
      case 'recover':
        this.towards(this.from,1);
        this.towards(this.rest,smoothstep(.05,.98,p));
        this.grip.y-=(heavy?.118:.071)*Math.sin(Math.PI*p);
        break;
      default: // includes a feint at *any* point in the charge
        this.towards(this.from,1);
        this.towards(this.rest,smoothstep(0,f.phase==='idle'?.145:1,p));
    }
  }

  /** The handle travels in its own arc around the shoulder. Cancel its
   * lateral offset so the outer point crosses the same ray as the hit
   * sample, even for different shoulder widths and a curved sabre. */
  align(f:Fighter,origin:Vector3) {
    if(f.strike==='overhead'||(f.phase!=='release'&&f.phase!=='windup'))return;
    const p=f.phase==='release'?this.progress:0;
    const weight=f.strike==='thrust'?smoothstep(.09,.37,p):
      f.phase==='windup'?smoothstep(.54,.97,this.progress):1;
    if(!weight)return;
    const yaw=f.strike==='slash'?slashArc(f.side,p):0;
    const lateral=origin.x*Math.cos(yaw)-origin.z*Math.sin(yaw);
    tip.set(f.weapon==='sabre'?sabreCurve:0,tipHeight[f.weapon],0).applyQuaternion(this.aim);
    const bearing=yaw+Math.asin(clamp(lateral/Math.hypot(tip.x,tip.z),-.82,.82));
    const correction=angleDiff(Math.atan2(-tip.x,-tip.z),bearing);
    this.aim.premultiply(roll.setFromAxisAngle(up,correction*weight));
  }

  private strike(f:Fighter,p:number,two:boolean,heavy:boolean){
    const side=f.side, arc=Math.sin(Math.PI*p);
    if(f.strike==='slash'){
      const sweep=side*(1-2*p);
      // The torso leads the tip, then unwinds under it at the far limit.
      this.set((two?.046:.173)+sweep*(two?.123:.209),.074-.19*p,-.36-.171*arc,
        sweep*1.41,.242-.51*p,side<0?Math.PI:0,
        -.897*sweep+.137*side*arc,-.04-.172*arc,-.138*sweep,.34+.29*arc);
    }else if(f.strike==='thrust'){
      const thrust=smoothstep(0,.55,p)*(1-.55*smoothstep(.55,1,p));
      this.set((two?.217:.357)-.113*thrust,-.094+.363*thrust,-.285-.312*thrust,
        -.26+.218*thrust,.155-.058*thrust,-1.33,
        -.395+.592*thrust,-.024-.513*thrust,-.12+.18*thrust,.68-.34*thrust);
    }else{
      const drop=smoothstep(0,.52,p), follow=smoothstep(.52,1,p);
      this.set((two?.179:.266)-.147*drop,.293-.272*drop-.168*follow,-.346-.172*arc,
        .239*(1-drop)-.16*follow,1.864-1.765*drop-(heavy?.338:.45)*follow,
        -Math.PI/2,-.398+.512*drop+.159*follow,.118-.332*drop-.067*follow,
        -.047+.17*drop,.11+.69*drop);
    }
  }
}
