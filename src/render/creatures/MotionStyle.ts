import type { CharacterId } from './Fox';
import { damp, smoothstep } from '../../core/math';

/** Motion is independent of the sculpt. Rowan uses the stag skeleton.
 * Bear and wolf are styles for the lab, not additional roster entries. */
export type MotionStyle = CharacterId | 'lion' | 'bear' | 'wolf';

interface Style {
  /** Natural angular frequency of the load spring in radians/second. */
  response:number;
  /** Shoulder roll, upward bounce, resting look and ear flex, in radians. */
  roll:number;
  bounce:number;
  glance:number;
  ear:number;
  /** Tail sweep in radians/second. */
  sweep:number;
}

export const MOTION_STYLES:Readonly<Record<MotionStyle,Style>>={
  fox:      { response:21, roll:.025, bounce:.010, glance:.24, ear:.18, sweep:2.42 },
  badger:   { response:15, roll:.072, bounce:.003, glance:.15, ear:.07, sweep:1.58 },
  rabbit:   { response:25, roll:.014, bounce:.036, glance:.29, ear:.31, sweep:2.91 },
  otter:    { response:21, roll:.037, bounce:.016, glance:.23, ear:.09, sweep:2.27 },
  stag:     { response:17, roll:.017, bounce:.005, glance:.14, ear:.12, sweep:1.74 },
  owl:      { response:19, roll:.028, bounce:.009, glance:.57, ear:0,   sweep:1.83 },
  squirrel: { response:26, roll:.019, bounce:.031, glance:.33, ear:.26, sweep:3.40 },
  beaver:   { response:16, roll:.064, bounce:.002, glance:.17, ear:.06, sweep:1.35 },
  lion:     { response:16, roll:.034, bounce:.004, glance:.18, ear:.10, sweep:1.46 },
  bear:     { response:13, roll:.080, bounce:.001, glance:.13, ear:.05, sweep:1.12 },
  wolf:     { response:22, roll:.018, bounce:.008, glance:.19, ear:.14, sweep:2.04 },
};

// A small, unsynchronised action between breaths. The eyes turn first,
// followed by a tilt of the head, then the ears or the tip of the tail.
interface Manner {
  period:number;
  pitch:number;
  tilt:number;
  perk:number;
  swish:number;
  sniff:number;
}
const MANNERS:Record<MotionStyle,Manner>={
  fox:      { period:6.8, pitch:.07,  tilt:.06,  perk:.13, swish:.19, sniff:.056 },
  badger:   { period:9.4, pitch:-.06, tilt:-.04, perk:.05, swish:.07, sniff:.022 },
  rabbit:   { period:5.9, pitch:.045, tilt:.1,   perk:.28, swish:.06, sniff:.03 },
  otter:    { period:7.8, pitch:.14,  tilt:.13,  perk:.08, swish:.16, sniff:0 },
  stag:     { period:9.9, pitch:.12,  tilt:.04,  perk:.08, swish:.06, sniff:0 },
  owl:      { period:6.1, pitch:-.12, tilt:-.32, perk:0,   swish:.11, sniff:0 },
  squirrel: { period:5.6, pitch:-.07, tilt:.1,   perk:.2,  swish:.32, sniff:.043 },
  beaver:   { period:9.2, pitch:-.09, tilt:.075, perk:.06, swish:.12, sniff:.017 },
  lion:     { period:9.7, pitch:.14,  tilt:.055, perk:.13, swish:.11, sniff:0 },
  bear:     { period:10,  pitch:.06,  tilt:.07,  perk:.09, swish:.04, sniff:.07 },
  wolf:     { period:6.6, pitch:.12,  tilt:-.11, perk:.19, swish:.16, sniff:.051 },
};

export class IdleVariation {
  look=0;
  pitch=0;
  tilt=0;
  perk=0;
  swish=0;
  step(style:MotionStyle,seed:number,time:number,dt:number,weight:number) {
    const m=MANNERS[style];
    const clock=time+seed*2.17;
    const cycle=Math.floor(clock/m.period),side=(cycle+seed)%2?1:-1;
    const t=(clock-cycle*m.period)*MOTION_STYLES[style].response/20;
    // Follow a sound, tip the head to listen, then return to the horizon.
    const aim=smoothstep(.13,.42,t)*(1-smoothstep(1.29,1.85,t));
    const hold=smoothstep(.29,.75,t)*(1-smoothstep(1.3,1.94,t));
    const sniff=smoothstep(.68,.81,t)*(1-smoothstep(.81,.97,t))+
      .68*smoothstep(1.02,1.13,t)*(1-smoothstep(1.13,1.32,t));
    const listen=smoothstep(0,.24,t)*(1-smoothstep(1.04,1.77,t));
    const flick=smoothstep(.44,.92,t)-1.58*smoothstep(.92,1.54,t)+.58*smoothstep(1.54,2.39,t);
    this.look=weight*aim*side;
    this.pitch=damp(this.pitch,weight*(hold*m.pitch+sniff*m.sniff),22,dt);
    this.tilt=damp(this.tilt,weight*side*hold*m.tilt,18,dt);
    this.perk=damp(this.perk,weight*side*listen*m.perk,20,dt);
    this.swish=damp(this.swish,weight*side*flick*m.swish,11,dt);
  }
}
