import { Vector3 } from 'three/webgpu';
import { signature, type SignatureId } from '../core/Celebrations';
import { clamp, damp, smoothstep } from '../core/math';
import { FIGURE, type Figure } from '../render/creatures/Figure';
import type { CharacterId } from '../render/creatures/Fox';
import { CUT } from '../render/creatures/Limbs';
import { MOTION_STYLES, type MotionStyle } from '../render/creatures/MotionStyle';
import { beats } from './PerformanceTracks';
import { CelebrationMotion } from './CelebrationMotion';

const BOW_SECONDS=2.1;

/** Durations in seconds. The walker or a new gesture ends a looping pose. */
export const SOCIAL_EMOTES = [
  { id:'wave',   label:'Wave',   duration:2.25 },
  { id:'cheer',  label:'Cheer',  duration:2.5 },
  { id:'clap',   label:'Clap',   duration:2.6 },
  { id:'dance',  label:'Dance',  duration:Infinity },
  { id:'bow',    label:'Bow',    duration:BOW_SECONDS },
  { id:'salute', label:'Salute', duration:2.25 },
  { id:'point',  label:'Point',  duration:2.25 },
  { id:'sit',    label:'Sit',    duration:Infinity },
  { id:'laugh', label:'Laugh', duration:2.55 },
  { id:'celebrate', label:'Victory', duration:2.8 },
  { id:'taunt', label:'Taunt', duration:2.4 },
  { id:'shrug', label:'Shrug', duration:2.2 },
  { id:'stretch', label:'Stretch', duration:3.7 },
  { id:'facepalm', label:'Facepalm', duration:2.65 },
  { id:'approval', label:'Thumbs up', duration:2.2 },
  { id:'signal', label:'Rally', duration:2.4 },
] as const;

export type SocialEmote = typeof SOCIAL_EMOTES[number]['id'];
export type Emote = SocialEmote | SignatureId | 'idle' | 'carry' | 'study' | 'tinker' | 'talk' | 'listen';

const durations=new Map<string,number>(SOCIAL_EMOTES.map(e=>[e.id,e.duration]));
export function isSocialEmote(name:string): name is SocialEmote {
  return durations.has(name);
}

/** The field signal uses the free left paw and a shorter envelope supplied
 * by the combat layer. Anchor the final beat to the replicated end time. */
export function sampleFieldSignal(out:Vector3,figure:Figure|undefined,gesture:'wave'|'point'|'cheer'|'signal',remaining:number) {
  const f=figure??FIGURE.fox, span=f.arm+f.fore, y=.47*f.torso;
  const t=clamp(2.03-remaining,0,2.03);
  if(gesture==='point') {
    const reach=beats.gather(t);
    return out.set(-f.shoulder+span*.07,y+span*(.16*reach-.08),-span*(.61+.35*reach));
  }
  if(gesture==='cheer') {
    const up=beats.cheer(t);
    return out.set(-f.shoulder-span*(.22+.15*up),y+span*(.17+.66*up),-span*(.58-.36*up));
  }
  if(gesture==='signal') {
    const come=beats.rally(t);
    return out.set(-f.shoulder-.32*span,y+span*(.25+.42*come),-span*(.66-.48*come));
  }
  const swing=beats.wave(t);
  return out.set(-f.shoulder-span*(.34+.22*swing),y+span*(.76-.09*swing*swing),-.32*span);
}

/** Spine-space targets. The ordinary arm solver handles the reach and
 * the transition between gestures, including interruptions mid-beat. */
export class SocialPose {
  readonly right = new Vector3();
  readonly left = new Vector3();
  private routine?:CelebrationMotion;
  leftGesture:Emote='idle';
  rightGesture:Emote='idle';
  step=0;
  stride=0;
  lift=0;
  hands = 0;
  lean = 0;
  twist = 0;
  roll = 0;
  nod = 0;
  dance = 0;
  sway = 0;
  weight = 0;
  tilt = 0;
  gaze = 0;
  lids = 0;
  jaw = 0;
  ear = 0;
  tail = 0;
  settle = 0;
  crane = 0;
  browContact = 0;

  update(id:CharacterId, action:Emote, age:number, dt:number, reduced:boolean, style:MotionStyle=id) {
    const f=FIGURE[id], reach=f.arm+f.fore, shoulder=.47*f.torso;
    const response=MOTION_STYLES[style].response;
    const clip=signature(action);
    const duration=clip?.duration??durations.get(action)??Infinity;
    // Preserve event times across characters. Quick scouts lead into a beat
    // earlier and heavy characters spend more time in the wind-up.
    const phase=age%duration;
    const lead=(response-19)*.011;
    const t=phase+lead*smoothstep(0,.54,phase)*smoothstep(0,.54,duration-phase);
    const strength=1+lead*1.55;
    const attack=action==='stretch'?.35:action==='salute'?.135:.21;
    const release=action==='bow'||action==='stretch'?.54:.36;
    const w=this.weight=smoothstep(0,attack,phase)*smoothstep(0,release,duration-phase);
    let lean=0,twist=0,roll=0,nod=0,tilt=0,gaze=0,lids=0,jaw=0,ear=0,tail=0,settle=0,crane=0;
    this.hands=0;this.browContact=0;
    this.leftGesture=this.rightGesture=action;
    let step=0;
    this.lift=0;
    if(clip?.character===id){
      const motion=this.routine??=new CelebrationMotion();
      motion.sample(clip,phase,reduced,this.left,this.right);
      this.hands=2;
      this.leftGesture=motion.left;
      this.rightGesture=motion.right;
      this.browContact=Number(motion.right==='salute');
      ({lean,twist,roll,nod,tilt,gaze,lids,jaw,ear,tail,settle,crane}=motion.body);
      step=motion.body.step*w;
      this.stride=damp(this.stride,motion.body.stride,30,dt);
      this.lift=motion.lift;
    }else switch(action) {
      case 'talk':
        jaw=reduced?.17:beats.talk((t*(1+lead))%1.65);
        break;
      case 'wave': {
        const swing=reduced?0:beats.wave(t);
        this.hands=1;
        this.right.set(f.shoulder+reach*(.32+.23*swing),shoulder+reach*(.74-.08*swing*swing),-.32*reach);
        roll=.065+.045*swing;
        twist=.11;tilt=-.09;tail=.27*swing;ear=-.06;
        break;
      }
      case 'cheer': {
        const up=reduced?1:beats.cheer(t);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.13+.32*up),shoulder+reach*(.1+.72*up),reach*(-.55+.4*up));
        this.left.copy(this.right);
        this.left.x*=-1;
        lean=.21*up-.1;nod=.085*up;tail=.35*up;ear=.1-.19*up;
        settle=.072*(1-up);crane=.03*up;jaw=.69*up;
        break;
      }
      case 'clap': {
        const open=reduced?0:beats.clap(t%.49);
        const gap=CUT[id].glove[2]+.42*reach*open;
        this.hands=2;
        this.right.set(gap,shoulder-reach*(.035+.13*open),-reach*(.69-.15*open));
        this.left.copy(this.right);
        this.left.x*=-1;
        nod=.095*open-.065;
        break;
      }
      case 'dance': {
        const beat=t*(1+lead);
        this.sway=reduced?0:beats.dance(beat%1.08);
        const sweep=reduced?0:beats.dance((beat+.27)%1.08);
        const reachUp=reduced?1:beats.dance((beat+1.01)%1.08);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.52+.18*sweep),shoulder+reach*(.1+.59*reachUp),reach*(-.3+.17*sweep));
        this.left.set(-f.shoulder-reach*(.52-.18*sweep),shoulder+reach*(.1-.59*reachUp),reach*(-.3-.17*sweep));
        roll=.18*reachUp;
        twist=.33*sweep;
        nod=.11*(1-2*this.sway*this.sway);tail=-.38*reachUp;gaze=-.16*sweep;
        break;
      }
      case 'bow': {
        const bend=reduced?1:smoothstep(.14,.65,phase)*(1-smoothstep(1.26,1.93,phase));
        this.hands=1;
        this.right.set(-.13*reach,.316*f.torso,-.47*reach);
        lean=-.58*bend;
        nod=-.25*bend;lids=bend*.8;ear=.3*bend;
        break;
      }
      case 'salute': {
        const snap=reduced?1:beats.salute(t);
        this.hands=1;
        this.right.set(f.shoulder+reach*(.24-.3*snap),shoulder+reach*(.79*snap-.22),reach*(-.59+.23*snap));
        this.browContact=snap;lean=.05;nod=.07*snap;ear=-.12*snap;
        break;
      }
      case 'point': {
        const aim=reduced?1:beats.gather(t);
        this.hands=1;
        this.right.set(.85*f.shoulder,shoulder+reach*(.36*aim-.29),-reach*(.54+.44*aim));
        lean=-.075*aim;twist=.16*aim;gaze=-.14*aim;
        break;
      }
      case 'laugh': {
        const exhale=reduced?.72:beats.laugh(t);
        this.hands=2;
        this.right.set(.16*reach,shoulder+reach*(.17-.09*exhale),-.62*reach);
        this.left.set(-.22*reach,shoulder-reach*(.36+.05*exhale),-.48*reach);
        lean=.06-.29*exhale;nod=.18-.34*exhale;roll=.07;tilt=.11;
        settle=.044*Math.max(0,exhale);crane=.046*exhale;
        ear=.08+.14*exhale;tail=.3*exhale;lids=.53+.43*exhale;jaw=.19+.81*exhale;
        break;
      }
      case 'celebrate': {
        const fist=reduced?1:beats.victory(t);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.08+.24*fist),shoulder+reach*(.96*fist-.11),reach*(-.56+.4*fist));
        this.left.set(-f.shoulder-.06*reach,shoulder-.66*reach,-.26*reach);
        settle=.08*(1-fist);crane=.042*fist;
        twist=-.19*fist;roll=.14*fist;lean=.24*fist-.13;nod=.22*fist;
        tail=.39*fist;ear=-.13*fist;jaw=.61*fist;
        break;
      }
      case 'taunt': {
        const beckon=reduced?.85:beats.beckon(t);
        this.hands=1;
        this.right.set(f.shoulder+.09*reach,shoulder+reach*(.38*beckon-.18),reach*(-.89+.39*beckon));
        twist=.27;lean=.1;gaze=-.21;nod=.16-.14*beckon;tilt=-.15;
        lids=.34;ear=.18;tail=.26*beckon;
        break;
      }
      case 'shrug': {
        const up=reduced?1:beats.shrug(t);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.22+.48*up),shoulder+reach*(.75*up-.57),-.48*reach);
        this.left.copy(this.right);this.left.x*=-1;this.left.y-=.095*reach*up;
        tilt=.24*up;roll=-.065;nod=-.15*up;crane=.083*up;
        ear=.31*up;gaze=.14*up;
        break;
      }
      case 'stretch': {
        const up=reduced?1:beats.stretch(t), side=reduced?.75:beats.side(t);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.64-.39*up),shoulder+reach*(1.3*up-.42),reach*(-.38+.27*up));
        this.left.copy(this.right);this.left.x*=-1;
        lean=.15*up-.05;roll=.33*side;nod=.13*up;crane=.052*up;
        tilt=-.12*side;tail=-.38*side;ear=.23*up;lids=.74*up;
        break;
      }
      case 'facepalm': {
        const cover=reduced?1:beats.facepalm(t);
        this.hands=1;
        this.right.set(f.shoulder-.12*reach,shoulder+reach*(.33*cover-.12),-.66*reach);
        this.browContact=cover;lean=-.12*cover;nod=-.31*cover;tilt=-.13*cover;
        ear=.52*cover;lids=cover;gaze=reduced?0:.16*(beats.nod(t)-.5)*cover;
        break;
      }
      case 'approval': {
        const up=reduced?1:beats.approve(t);
        this.hands=1;
        this.right.set(f.shoulder-.04*reach,shoulder+reach*(.56*up-.5),reach*(-.53-.32*up));
        nod=reduced?-.08:-.22*beats.nod(t);twist=.23*up;gaze=-.24*up;
        tilt=.12*up;ear=-.12*up;tail=.32*up;
        break;
      }
      case 'signal': {
        const come=reduced?1:beats.rally(t);
        this.hands=1;
        this.right.set(f.shoulder+.32*reach,shoulder+reach*(.25+.42*come),-reach*(.66-.48*come));
        lean=-.08;twist=.11*come;nod=-.13*come;ear=.15*come;
        break;
      }
    }
    const body=w*strength;
    // Let the head lead the torso. Cloth, ears and tail trail their host.
    this.lean=damp(this.lean,lean*body,15,dt);
    this.twist=damp(this.twist,twist*w,16,dt);
    this.roll=damp(this.roll,roll*body,15,dt);
    this.nod=damp(this.nod,nod*body,21,dt);
    this.tilt=damp(this.tilt,tilt*w,19,dt);
    this.gaze=damp(this.gaze,gaze*w,25,dt);
    this.lids=damp(this.lids,lids*w,23,dt);
    this.jaw=damp(this.jaw,clamp(jaw*w,0,1),25,dt);
    this.ear=damp(this.ear,ear*body,response*.74,dt);
    this.tail=damp(this.tail,tail*body,response*.42,dt);
    this.settle=damp(this.settle,settle*body,18,dt);
    this.step=damp(this.step,reduced?0:step,26,dt);
    this.crane=damp(this.crane,crane*w,19,dt);
    this.dance=damp(this.dance,Number(action==='dance'&&!reduced),15,dt);
  }
}
