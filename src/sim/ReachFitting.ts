import type { Vector3 } from 'three/webgpu';
import { lerp, smoothstep } from '../core/math';
import type { IronColossus } from './Colossus';
import { localPoint } from './ColossusPlatforms';

// The starboard cradle hangs outboard of the walkable deck between the
// signal towers. The axle sits in front of the two skyline gears at G.
export const CRADLE_X = 15, CRADLE_Y = 6.2, CRADLE_Z = 2;
const axleX = 598.25, axleY = 109, rim = 5.08;

/** The actual right palm supports the wheel. Reach around the forward
 * tower, raise from underneath, then swing inboard to the dam axle. */
export function reachFittingPalm(u: IronColossus, progress: number, out: Vector3) {
  const approach = smoothstep(0, .15, progress);
  const pick = smoothstep(.15, .21, progress);
  const lift = smoothstep(.21, .38, progress);
  const seat = smoothstep(.38, 1, progress);
  const arc = 4 * lift * (1 - lift);
  const height = u.deck.y - u.pos.y + CRADLE_Y - rim;
  localPoint(u, out, 21 + 1.7 * approach + 4 * Math.sin(Math.PI * approach),
    lerp(16, height - 1.25, approach) + 1.25 * pick, lerp(-25, CRADLE_Z, approach));
  out.x = lerp(out.x, axleX - 2.3 + 2.3 * seat, lift);
  out.y = lerp(out.y, axleY - rim, lift) + 7 * arc;
  out.z = lerp(out.z, 0, lift) + 2.2 * arc;
}

/** Coordinate the cargo and the hand on the same clock. Avoid reading the
 * animated hand on the return trip so the installed wheel stays in place. */
export function reachWheelCenter(u: IronColossus, progress: number, slip: number, out: Vector3) {
  if (progress > .15) {
    reachFittingPalm(u, progress, out);
    const shift = 7.7 * (1 - smoothstep(.15, .21, progress));
    out.x -= shift * Math.cos(u.yaw);
    out.z += shift * Math.sin(u.yaw);
    out.y += rim + 1.25 * (1 - smoothstep(.15, .21, progress));
    return;
  }
  localPoint(u, out, CRADLE_X + slip * 3.6, u.deck.y - u.pos.y + CRADLE_Y - 2.7 * slip,
    CRADLE_Z - 4.1 * slip);
}
