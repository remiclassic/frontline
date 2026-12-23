import type { CharacterId } from './Fox';

/**
 * Body measurements in metres, local to the render skeleton. The torso ratio
 * includes the shoulder and neck sockets. These values never enter Soldier,
 * movement, camera height or hit testing.
 */
export interface Figure {
  shoulder: number; torso: number; arm: number; fore: number;
  hip: number; thigh: number; shin: number; stance: number;
  // Weight transfer, push-off and the angle of the spine at rest.
  roll: number; spring: number; tilt: number; breath: number;
}
export const FIGURE: Record<CharacterId, Figure> = {
  fox:      { shoulder: .251, torso: 1.01, arm: .28,  fore: .295, hip: .105, thigh: .426, shin: .451, stance: .058, roll: .024, spring: 1,    tilt: .046,  breath: 1.64 },
  badger:   { shoulder: .305, torso: 1.02, arm: .302, fore: .316, hip: .138, thigh: .382, shin: .375, stance: .065, roll: .072, spring: .68,  tilt: -.064, breath: 1.31 },
  rabbit:   { shoulder: .202, torso: .89,  arm: .249, fore: .271, hip: .088, thigh: .349, shin: .392, stance: .028, roll: .014, spring: 1.32, tilt: .004,  breath: 2.12 },
  otter:    { shoulder: .229, torso: 1.03, arm: .268, fore: .281, hip: .098, thigh: .363, shin: .368, stance: .043, roll: .037, spring: 1.08, tilt: -.024, breath: 1.77 },
  stag:     { shoulder: .274, torso: 1.11, arm: .31,  fore: .324, hip: .119, thigh: .447, shin: .49,  stance: .068, roll: .017, spring: .78,  tilt: .032,  breath: 1.18 },
  owl:      { shoulder: .226, torso: .9,   arm: .251, fore: .268, hip: .104, thigh: .315, shin: .345, stance: .042, roll: .028, spring: .84,  tilt: -.06,  breath: 1.49 },
  squirrel: { shoulder: .194, torso: .83,  arm: .239, fore: .256, hip: .082, thigh: .324, shin: .35,  stance: .051, roll: .019, spring: 1.44, tilt: -.087, breath: 2.37 },
  beaver:   { shoulder: .295, torso: .99,  arm: .291, fore: .315, hip: .141, thigh: .354, shin: .34,  stance: .049, roll: .064, spring: .62,  tilt: -.017, breath: 1.42 },
};
