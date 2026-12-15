import { Vector3 } from 'three/webgpu';
import { smoothstep } from '../../core/math';
import { diveCatch, rollTuck, wallPlant } from '../../player/TraversalView';
import type { Gait } from '../../sim/Gait';

/** Offsets in eye space. Filter the composed pose, so an interrupted move
 * or a slide straight into a jump starts from the last visible hold. */
export class TraversalPose {
  readonly offset = new Vector3();
  readonly turn = new Vector3();
  fold = 0;
  wall = 0;
  private active = false;

  reset() {
    this.offset.setScalar(0);
    this.turn.setScalar(0);
    this.fold = this.wall = 0;
    this.active = false;
  }

  sample(dt: number, g: Gait, weight: number, landingMotion: number) {
    const { slide, roll, combatDive: dive, chainJump: jump, travelSide: side, travelForward: forward } = g;
    const { wallRun: run, wallKick: kick, wallSide } = g;
    const moving = slide || roll || dive || jump || run || kick;
    if (!moving && !this.active) return false;
    const blend = -Math.expm1(-31*dt/Math.sqrt(weight));
    // Roll the shoulders across the chest, then lead with the same side
    // on recovery. Only the hands turn with the body, never the lens.
    const curl = rollTuck(g);
    const across = roll*(1-2*smoothstep(.21,.79,g.rollPhase));
    // Extend with the dive, absorb contact on the forearms and let the
    // prone hold take over. A backward dive draws the arms in instead.
    const reach = dive*smoothstep(.04,.32,g.divePhase)*(1-smoothstep(.36,.59,g.divePhase));
    const press = diveCatch(g)*landingMotion;
    const lag = side*(.019*slide+.042*across+.036*reach+.018*jump);
    // Draw the inside elbow in to clear the wall. Ease both wrists over
    // each step, then let their weight trail the outward spring.
    const plant=wallPlant(g);
    const lean=wallSide*(run-.46*kick);
    this.wall+=blend*(wallSide*run-this.wall);
    const p = this.offset, r = this.turn;
    p.x += blend*(-lag-.016*slide-.023*curl-.031*lean-p.x);
    p.y += blend*(-.015*slide-.066*curl-.013*dive-.026*press-.017*jump-.015*plant-.021*kick-p.y);
    p.z += blend*(.024*slide+.056*curl-.055*reach*forward+.03*press+.024*jump*forward+.033*run+.018*kick-p.z);
    r.x += blend*(-.037*slide-.18*curl+.046*reach-.128*press-.042*jump-.044*plant-.037*kick-r.x);
    r.y += blend*(.058*slide+.24*curl+.088*side*across+.052*reach*side+.054*jump*side+.067*lean-r.y);
    r.z += blend*(.126*slide+.16*curl-.31*side*roll-.13*side*dive-.092*jump*side-.184*lean-r.z);
    this.fold += blend*(.88*curl+.27*slide+.32*jump-.42*reach+.2*run+.32*kick-this.fold);
    if (!moving && p.lengthSq()+r.lengthSq()+this.fold*this.fold+this.wall*this.wall < 1e-9) this.reset();
    else this.active = true;
    return this.active;
  }
}
