import type { CharacterId } from './Fox';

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
