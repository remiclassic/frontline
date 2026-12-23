import {ironwildLayer,sabreCut} from './Ironwild';
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { angleDiff, clamp, damp, lerp, smoothstep } from '../core/math';
import { slashArc, type Fighter, type MeleePhase, type MeleeWeapon } from '../sim/Melee';
import { lowerGrip, sabreCurve, tipHeight } from './MeleeArt';

const angles=new Euler(0,0,0,'YXZ'), roll=new Quaternion(), up=new Vector3(0,1,0);
const tip=new Vector3(),drift=new Quaternion();

// Glove xyz, bearing, elevation, roll, shoulder turn, pitch, bank,
// knee bend and supporting leg. Each carry has its own centre of mass.
type Key=[number,number,number,number,number,number,number,number,number,number,number];
type Style={
  width:number; ready:Key; show:Key; guard:Key; first?:Key;
  high:number; low:number; settle:number;
};
const styles:Record<MeleeWeapon,Style>={
  longsword:{
    width:.179,high:.49,low:-.25,settle:.12,
    ready:[.208,-.091,-.423, 1.13,1.12,.54, -.45,-.057,-.089,.4,-.36],
    first:[.128,-.117,-.434, .65,.91,-.36, -.19,-.042,-.02,.28,-.16],
    show:[.226,-.031,-.387, 1.68,1.034,1.43, -.535,-.067,-.099,.47,-.51],
    guard:[.239,.024,-.461, -1.23,.42,-.62, .18,.006,.047,.48,-.35],
  },
  sabre:{
    width:.17,high:.26,low:-.22,settle:.056,
    ready:[.48,-.2,-.27, 1.49,-.24,-1.2, .55,-.14,.09,.48,-.46],
    first:[.357,-.216,-.399, .38,.28,-.61, .37,-.097,.052,.34,-.41],
    show:[.505,-.23,-.268, 1.53,-.36,-1.41, .58,-.14,.113,.54,-.57],
    guard:[.308,.015,-.482, -1.08,.54,-.85, .46,-.05,.075,.45,-.31],
  },
  axe:{
    width:.22,high:.54,low:-.327,settle:.21,
    ready:[.236,-.19,-.385, 1.51,.05,-1.31, -.53,-.126,.086,.57,.39],
    first:[.143,-.19,-.426, .76,.282,-2.72, -.26,-.102,.034,.49,.42],
    show:[.26,-.161,-.399, 1.66,-.132,-1.48, -.64,-.155,.114,.65,.52],
    guard:[.266,.018,-.406, -1.34,.215,-1.21, .115,-.076,-.067,.62,-.56],
  },
  maul:{
    width:.216,high:.44,low:-.244,settle:.258,
    ready:[.287,-.066,-.351, 2.44,.96,-.41, -.52,-.105,-.095,.53,.39],
    show:[.284,.021,-.286, 2.47,.795,2.066, -.75,-.149,-.137,.672,.56],
    first:[.156,-.21,-.417, .84,.556,.37, -.28,-.084,-.066,.46,.36],
    guard:[.219,-.047,-.433, -1.42,.144,.035, .097,-.101,.052,.73,-.52],
  },
};
const shieldCarry:Key=[.426,-.238,-.219,1.73,-.338,-1.32, -.405,-.155,.125,.65,-.51];
const shieldGuard:Key=[.314,-.124,-.255,1.16,.798,-.87, -.49,-.136,-.086,.648,-.61];

/** Toe-off and heel catch coincide with FootPlacement.bound. */
export function dodgeArc(progress:number){
  const u=clamp((progress-.112)/.608,0,1);
  return 4*u*(1-u);
}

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
  // -1 loads the leading (left) leg, +1 the trailing leg. This track
  // can cross centre before the shoulders finish their turn.
  weight=0;
  cover=0;
  push=0;
  draw=0;
  set(x:number,y:number,z:number,azimuth:number,elevation:number,edge:number,
      twist:number,lean:number,bank:number,load:number,weight:number) {
    this.grip.set(x,y,z);
    this.aim.setFromEuler(angles.set(elevation-Math.PI/2,-azimuth,0))
      .multiply(roll.setFromAxisAngle(up,edge));
    this.twist=twist;
    this.lean=lean;
    this.bank=bank;
    this.load=load;
    this.weight=weight;
    this.cover=this.push=this.draw=0;
  }
  towards(p:Pose,t:number,anchor?:Quaternion) {
    this.grip.lerp(p.grip,t);
    // A breathing target can cross the 180° boundary mid-blend and
    // reverse the shortest arc in a single frame. Choose the arc once
    // on entry, then layer only the small change since that sample.
    if(anchor&&t>0&&t<1){
      roll.copy(anchor).invert().multiply(p.aim);
      this.aim.slerp(anchor,t).multiply(drift.identity().slerp(roll,t));
    }else this.aim.slerp(p.aim,t);
    this.twist=lerp(this.twist,p.twist,t);
    this.lean=lerp(this.lean,p.lean,t);
    this.bank=lerp(this.bank,p.bank,t);
    this.load=lerp(this.load,p.load,t);
    this.weight=lerp(this.weight,p.weight,t);
    this.cover=lerp(this.cover,p.cover,t);
    this.push=lerp(this.push,p.push,t);
    this.draw=lerp(this.draw,p.draw,t);
  }
}

export class MeleeMotion extends Pose {
  ironwild=import.meta.env.DEV && typeof location!=='undefined' && new URLSearchParams(location.search).get('ironwild')==='1';
  private readonly from=new Pose();
  private readonly rest=new Pose();
  private readonly restAnchor=new Quaternion();
  private phase?:MeleePhase;
  private progress=0;
  get progressValue(){return this.progress;}
  private idleAt=-Infinity;
  private reveal=0;
  private last=-Infinity;
  private ready=0;
  dodgeSide=0;
  dodgeForward=0;
  width=.14;

  /** The release is phase-locked to Fighter.contacts. Charge, checks and
   * recovery can be interrupted, so start each from the *displayed* pose. */
  sample(f:Fighter,t:number,preview:boolean,reduced:boolean,reset:boolean,p=f.progress,move=0,step=0,first=false){
    // A second impact can restart a stagger without changing its name.
    const changed=f.phase!==this.phase||reset||p<this.progress;
    this.progress=p;
    const opening=f.evadeWindow>0?smoothstep(0,.16,f.evadeWindow):0;
    this.ready=reset||reduced?0:damp(this.ready,opening,24,Math.max(0,t-this.last));
    this.last=t;
    const two=!!lowerGrip(f.weapon), heavy=f.weapon==='maul'||f.weapon==='axe';
    const breath=reduced?0:Math.sin(t*2.4+f.id);
    // A slower, held shift between feet. Stagger the timing across the
    // line-up and let the arms settle after the change of support.
    const beat=t*(heavy?1.04:1.35)+f.id*2.17;
    const shift=reduced?0:smoothstep(-.69,.69,Math.sin(beat))*2-1;
    const lag=reduced?0:Math.sin(beat-.58);
    const tired=(1-f.stamina/100)**2;
    if(changed)this.from.towards(this,1);
    const style=styles[f.weapon], rest=this.rest;
    const shield=f.shield!=='none';
    const v1=this.ironwild&&!first&&!reduced&&shield&&f.weapon==='sabre';
    const cut=v1&&!f.bashing&&f.strike==='slash';
    this.width=shield?.205:style.width;
    rest.set(...(first&&style.first?style.first:shield?shieldCarry:preview?style.show:style.ready));
    const stride=move*(reduced?.28:1);
    const sway=stride*Math.sin(step-.47);
    rest.weight+=(preview?.25:.49)*shift*(1-move);
    rest.grip.x+=.021*lag;
    rest.grip.y+=.017*breath-.049*tired+.027*stride*Math.sin(2*step-.79);
    rest.grip.z+=(two?.028:.094)*sway+.026*lag;
    rest.twist+=.076*sway+.083*lag;
    rest.bank-=.031*shift;
    rest.load-=.033*breath;
    if(preview){
      rest.load+=.14+.078*shift;
      rest.lean-=.05+.022*lag;
      rest.grip.z+=.04*lag;
    }
    rest.aim.multiply(roll.setFromEuler(angles.set(.027*breath-.115*tired+.055*sway,
      .062*sway+.048*lag,.036*sway)));
    // Tuck long tips closer to the shoulder while running. The free
    // sabre arm trails the stride, with the edge outside the boot line.
    if(!first){
      rest.aim.premultiply(roll.setFromEuler(angles.set((two?.19:.12)*stride,
        (two?.34:-.36)*stride,(two?.049:.126)*sway)));
      rest.grip.y+=stride*(two?.048:.076);
    }
    if(this.ready){
      // Keep the outside shoulder drawn back for the brief return window.
      const k=this.ready*(first?.46:1);
      rest.grip.y+=.113*k;
      rest.grip.z+=.057*k;
      rest.twist-=.282*k;
      rest.load+=.196*k;
      rest.aim.premultiply(roll.setFromEuler(angles.set(.186*k,-.107*k,.263*k)));
    }
    if(reset)this.reveal=t;
    if(preview&&!reduced&&t-this.reveal<.53){
      const ease=1-smoothstep(0,.53,t-this.reveal);
      rest.grip.y-=.093*ease;
      rest.aim.premultiply(roll.setFromEuler(angles.set(.17*ease,-.43*ease,.22*ease)));
      rest.twist-=.21*ease;
      rest.load+=.135*ease;
    }
    // The line-up freezes simulation progress during the countdown.
    // Only a return from another pose needs an entry blend.
    if(changed)this.restAnchor.copy(rest.aim);
    if(changed&&f.phase==='idle')this.idleAt=this.phase&&!reset?t:-Infinity;
    if(!this.phase||reset)this.from.towards(this.rest,1);
    this.phase=f.phase;
    switch(f.phase){
      case 'release':
        if(cut)sabreCut(this,f,p);else this.strike(f,p,two,heavy);
        break;
      case 'windup': {
        if(cut)sabreCut(this,f,0);else this.strike(f,0,two,heavy);
        const weight=this.weight;
        this.towards(this.from,1-smoothstep(.06,.94,p));
        this.weight=lerp(this.from.weight,weight,smoothstep(0,.69,p));
        // Compress first, then open up into a short held silhouette.
        // Both ends have zero speed so a chained pose can start here.
        const gather=Math.sin(Math.PI*smoothstep(0,.86,p))**2;
        const coil=f.evadeCounter&&!reduced?gather:0;
        this.load+=(heavy?.24:.17)*gather+.189*coil;
        this.grip.y-=(heavy?.132:two?.086:.04)*gather+.054*coil;
        this.grip.z+=.081*coil;
        this.lean-=.093*gather;
        break;
      }
      case 'guard': {
        const catchBeat=smoothstep(.26,.42,f.riposte)*(1-smoothstep(.42,.5,f.riposte));
        this.set(...(shield?shieldGuard:style.guard));
        if(shield)this.cover=1;
        this.grip.y+=.044*catchBeat+.011*breath;
        this.grip.z+=.089*catchBeat+.015*lag;
        this.lean+=.092*catchBeat;
        this.weight+=.22*shift+.81*catchBeat;
        this.load+=.145*catchBeat-.026*breath;
        this.towards(this.from,1-smoothstep(0,.96,p));
        break;
      }
      case 'stagger': {
        const hit=f.impact, side=hit?.right??0;
        const low=hit?.strike==='overhead'&&hit.kind!=='recoil';
        const back=hit?.forward??1;
        this.set(two?.159:.37,low?-.2:-.034,-.347,1.16,1.05,.54,
          -.27*side,(low?-.17:.113)*back,.12*side,low?.83:.58,.69*back);
        // Recoil from the displayed bearing instead of swinging through
        // the whole circle to a fixed pose when interrupted mid-cut.
        this.aim.setFromEuler(angles.set(low?-.09:.21,-.18*side,.105*back)).multiply(this.from.aim);
        this.grip.lerp(this.from.grip,.59);
        this.twist=lerp(this.from.twist,this.twist,.49);
        this.towards(this.from,1-smoothstep(0,.29,p));
        this.towards(this.rest,smoothstep(.29,1,p),this.restAnchor);
        break;
      }
      case 'dodge': {
        // Velocity is zero at takeoff. Keep the committed world direction
        // as the torso turns, including the first and last displayed poses.
        const s=Math.sin(f.yaw),c=Math.cos(f.yaw);
        const lane=this.dodgeSide=f.dodgeX*c-f.dodgeZ*s;
        const advance=this.dodgeForward=-f.dodgeX*s-f.dodgeZ*c;
        const back=Math.max(0,-advance),amplitude=reduced?.28:1;
        const flight=dodgeArc(p);
        const catchStep=smoothstep(.41,.835,p);
        const open=amplitude*(first?.53:1);
        const sweep=lane*open*(1-1.27*catchStep);
        this.set((two?.193:.404)-.116*sweep,-.165+open*(.124*flight-.094*catchStep),
          -.383+.066*open*flight,.873-.674*sweep,.535+open*(.327*back+.206*lane-.163*catchStep),
          -.76+.43*sweep,.532*sweep-.21*back*open,-.053-.065*advance*open,
          -.133*sweep,.56-.37*flight+.24*catchStep,lane*amplitude*(catchStep-.24));
        this.cover=shield?.39+.29*back:0;
        this.towards(this.from,1-smoothstep(0,.405,p));
        this.towards(this.rest,smoothstep(.635,1,p),this.restAnchor);
        // Compress before toe-off and take the landing on a soft knee.
        this.load+=amplitude*(.29*Math.sin(Math.PI*smoothstep(0,.26,p))+
          .23*Math.sin(Math.PI*smoothstep(.65,1,p)));
        break;
      }
      case 'recover': {
        this.towards(this.from,1);
        const finish=(f.combo===3||f.evadeCounter)&&!reduced;
        this.towards(this.rest,smoothstep(style.settle+(finish?.085:0),1,p),this.restAnchor);
        // Arrest the body on bent knees. The hands follow through while
        // the pelvis is already coming back over the feet.
        const absorb=Math.sin(Math.PI*smoothstep(0,.53,p))**2;
        this.weight=lerp(this.from.weight,this.rest.weight,smoothstep(.04,.8,p));
        this.load+=(heavy?.18:.116)*absorb;
        this.twist+=(f.strike==='slash'?.127*f.side:.067)*absorb;
        // Gather the low crescent up and around the hip. Taking the
        // shortest path back to the low carry would plough through sand.
        const gather=f.weapon==='axe'?Math.sin(Math.PI*smoothstep(.13,1,p)):0;
        this.grip.y+=.198*gather-(heavy?.098:.061)*Math.sin(Math.PI*p);
        this.grip.z-=.07*gather;
        if(finish){
          const flourish=Math.sin(Math.PI*smoothstep(.23,1,p));
          this.grip.y+=.138*flourish;
          this.grip.x+=.085*flourish;
          this.aim.premultiply(roll.setFromEuler(angles.set(.29*flourish,-.24*flourish,.16*flourish)));
          if(f.evadeCounter){
            this.twist+=.19*f.side*flourish;
            this.aim.multiply(roll.setFromAxisAngle(up,.52*f.side*flourish));
          }
        }
        break;
      }
      case 'idle':
        this.towards(this.from,1);
        this.towards(this.rest,smoothstep(0,.145,t-this.idleAt),this.restAnchor);
        break;
      default: // includes a feint at *any* point in the charge
        this.towards(this.from,1);
        this.towards(this.rest,smoothstep(0,1,p),this.restAnchor);
    }
    if(v1)ironwildLayer(this,f,p);
  }

  /** The handle travels in its own arc around the shoulder. Cancel its
   * lateral offset so the outer point crosses the same ray as the hit
   * sample, even for different shoulder widths and a curved sabre. */
  align(f:Fighter,origin:Vector3) {
    if(f.bashing||f.strike==='overhead'||(f.phase!=='release'&&f.phase!=='windup'))return;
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
    const side=f.side, arc=Math.sin(Math.PI*p),style=styles[f.weapon];
    const hammer=f.weapon==='maul', axe=f.weapon==='axe';
    if(f.bashing){
      // The shield leads. The sword stays outside the shield and behind
      // its face through compression, drive and recoil.
      const drive=smoothstep(0,.5,p)*(1-.46*smoothstep(.57,1,p));
      this.set(.394,-.107-.119*drive,-.216+.125*drive,1.39+.474*drive,.507-.531*drive,
        -1.13,-.217-.676*drive,-.058-.227*drive,-.084-.093*drive,
        .802-.39*drive,.56-1.41*drive);
      this.cover=1;
      this.push=drive;
      this.draw=1-drive;
      return;
    }
    if(f.strike==='slash'){
      const sweep=side*(1-2*p), returning=f.combo===2||f.evadeCounter;
      // The second cut traces a rising path from the first finish.
      // Accelerate the shoulders through the middle of the cut while
      // the tip follows the same bearing used for contact.
      const high=returning?style.low:style.high+(f.combo===3?.21:0);
      const low=returning?style.high:style.low;
      const turn=side*(1-2*smoothstep(0,hammer?.83:axe?.89:.95,p));
      const rise=(returning?-1:1)*(heavy?.142:.091)*(1-2*p);
      // The torso leads the tip, then unwinds under it at the far limit.
      // Local -X is the cutting edge. Roll it into the incline of the
      // swing, including on the reverse, rising and steeper finishing cuts.
      const incline=Math.atan2((low-high)*6*p*(1-p),Math.PI*.8);
      const edge=(side<0?Math.PI:0)+side*incline-.094*turn;
      this.set((two?.046:.173)+sweep*(two?.123:.209),rise-.019,-.36-.171*arc,
        sweep*1.41,lerp(high,low,smoothstep(0,1,p)),edge,
        -(heavy?.98:two?.88:.79)*turn,-.04-(heavy?.205:.151)*arc,-.181*sweep,
        (hammer?.47:axe?.38:two?.33:.25)+(heavy?.32:.235)*arc,
        side*(.82-1.6*smoothstep(0,hammer?.75:.79,p)));
    }else if(f.strike==='thrust'){
      const thrust=smoothstep(0,.55,p)*(1-.55*smoothstep(.55,1,p));
      this.set((two?.217:.357)-.113*thrust,-.094+.363*thrust,-.285-.312*thrust,
        -.26+.218*thrust,.155-.058*thrust,-1.33,
        -(two?.395:.55)*(1-thrust)+.204*thrust,-.024-.513*thrust,
        -.145+.23*thrust,(heavy?.79:.63)-.316*thrust,
        .76-1.57*smoothstep(0,.52,p)+.39*smoothstep(.62,1,p));
    }else{
      const drop=smoothstep(0,.465,p), follow=smoothstep(.465,1,p);
      const lift=hammer?2.16:axe?1.99:two?1.864:1.68;
      this.set((two?.179:.266)-.147*drop,.293-.272*drop-.168*follow,-.346-.172*arc,
        (axe?.47:.239)*(1-drop)-.16*follow,lerp(lift,.099,drop)-(heavy?.338:.45)*follow,
        -Math.PI/2,-(axe?.66:.398)*(1-drop)+.114*drop+.159*follow,.118-.332*drop-.067*follow,
        -.112+.263*drop,.11+(hammer?.79:axe?.695:two?.621:.47)*drop,.72-1.46*drop);
    }
  }
}
