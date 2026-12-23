import { angleDiff } from '../core/math';

/** Follow the shortest arc at a bounded angular speed, easing into the
 * final bearing. Integrate both parts if the boundary falls mid-frame. */
export function turnToward(yaw:number, target:number, dt:number, limit:number, response:number) {
  const delta=angleDiff(yaw,target), distance=Math.abs(delta);
  const cruise=Math.max(0,(distance-limit/response)/limit);
  if(dt<=cruise)return yaw+Math.sign(delta)*limit*dt;
  const remaining=(distance-limit*cruise)*Math.exp(-response*(dt-cruise));
  return yaw+Math.sign(delta)*(distance-remaining);
}
