import { Vector3 } from 'three/webgpu';
import { smoothstep, TAU } from '../core/math';
import { FIGURE } from '../render/creatures/Figure';
import type { CharacterId } from '../render/creatures/Fox';
import { CUT } from '../render/creatures/Limbs';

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
] as const;

export type SocialEmote = typeof SOCIAL_EMOTES[number]['id'];
export type Emote = SocialEmote | 'idle' | 'carry' | 'study' | 'tinker' | 'talk' | 'listen';

export function isSocialEmote(name:string): name is SocialEmote {
  return SOCIAL_EMOTES.some(e=>e.id===name);
}

/** Spine-space targets. The ordinary arm solver handles the reach and
 * the transition between gestures, including interruptions mid-beat. */
export class SocialPose {
  readonly right = new Vector3();
  readonly left = new Vector3();
  hands = 0;
  lean = 0;
  twist = 0;
  roll = 0;
  nod = 0;
  dance = 0;
  sway = 0;

  update(id:CharacterId, action:Emote, age:number, dt:number, reduced:boolean) {
    const f=FIGURE[id], reach=f.arm+f.fore, shoulder=.47*f.torso;
    let lean=0, twist=0, roll=0, nod=0;
    this.hands=0;
    switch(action) {
      case 'wave': {
        const swing=reduced?0:Math.sin(age*10);
        this.hands=1;
        this.right.set(f.shoulder+reach*(.32+.23*swing),shoulder+reach*(.72-.08*swing*swing),-.32*reach);
        roll=.065+.045*swing;
        twist=.11;
        break;
      }
      case 'cheer': {
        // Three overhead pumps, drawing the elbows back between each.
        const up=reduced?1:.5-.5*Math.cos(TAU*age/.8);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.13+.32*up),shoulder+reach*(.1+.72*up),reach*(-.55+.4*up));
        this.left.copy(this.right);
        this.left.x*=-1;
        lean=.21*up-.1;
        nod=.085*up;
        break;
      }
      case 'clap': {
        // Briefly hold contact, allowing the wrist smoothing to catch up.
        const open=reduced?0:smoothstep(-.32,.98,Math.cos(TAU*age/.48));
        const gap=CUT[id].glove[2]+.42*reach*open;
        this.hands=2;
        this.right.set(gap,shoulder-reach*(.035+.13*open),-reach*(.69-.15*open));
        this.left.copy(this.right);
        this.left.x*=-1;
        nod=.095*open-.065;
        break;
      }
      case 'dance': {
        // Alternate a high paw and a low sweep while shifting the weight
        // onto the supporting boot. Keep a still silhouette in reduced motion.
        const phase=age*TAU*.95;
        this.sway=reduced?0:Math.sin(phase);
        const sweep=reduced?0:Math.cos(phase);
        const reachUp=reduced?1:Math.sin(phase-.36);
        this.hands=2;
        this.right.set(f.shoulder+reach*(.52+.18*sweep),shoulder+reach*(.1+.59*reachUp),reach*(-.3+.17*sweep));
        this.left.set(-f.shoulder-reach*(.52-.18*sweep),shoulder+reach*(.1-.59*reachUp),reach*(-.3-.17*sweep));
        roll=.18*reachUp;
        twist=.33*sweep;
        nod=.11*(1-2*this.sway*this.sway);
        break;
      }
      case 'bow': {
        // The fitting-room preview keeps playing after a single bow.
        const phase=age%BOW_SECONDS;
        const bend=reduced?1:smoothstep(.14,.65,phase)*(1-smoothstep(1.26,1.93,phase));
        this.hands=1;
        this.right.set(-.13*reach,.316*f.torso,-.47*reach);
        lean=-.58*bend;
        nod=-.25*bend;
        break;
      }
      case 'salute':
        this.hands=1;
        this.right.set(.91*f.shoulder,.786*f.torso,-.41*reach);
        lean=.05;
        nod=.07;
        break;
      case 'point':
        this.hands=1;
        this.right.set(.85*f.shoulder,shoulder+.07*reach,-.98*reach);
        lean=-.075;
        twist=.16;
        break;
    }
    const blend=1-Math.exp(-15*dt);
    this.lean+=(lean-this.lean)*blend;
    this.twist+=(twist-this.twist)*blend;
    this.roll+=(roll-this.roll)*blend;
    this.nod+=(nod-this.nod)*blend;
    this.dance+=(Number(action==='dance'&&!reduced)-this.dance)*blend;
  }
}
