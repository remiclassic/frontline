import { clamp, damp, smoothstep, TAU } from '../core/math';
import type { Gait } from '../sim/Gait';

// The lens and both hands follow one contact beat. Start unloading as
// the elbows take the weight and the player settles into prone.
export const diveCatch = (g: Gait) =>
  g.combatDive*smoothstep(.43,.56,g.divePhase)*(1-smoothstep(.56,.8,g.divePhase));
export const rollTuck = (g: Gait) => g.roll*Math.sin(Math.PI*g.rollPhase);
// One compression per foot, just after the sole meets the wall. Both
// hands and lens follow the travelled distance, including on longer runs.
export const wallPlant = (g:Gait) =>
  g.wallRun ? g.wallRun*(.5+.5*Math.cos(TAU*(2*g.wallPhase-.18))) : 0;

/** The controller owns eye clearance, FOV smoothing and accessibility
 * scaling. Keep these extra cues separate from the player's aim. */
export class TraversalView {
  quiet = 0;
  roll = 0;
  dip = 0;
  fov = 0;
  private tilt = 0;
  private compression = 0;

  reset() {
    this.quiet = this.roll = this.dip = this.fov = this.tilt = this.compression = 0;
  }

  update(dt: number, g: Gait, ads: number) {
    const { slide, combatDive: dive, roll, chainJump: jump, wallRun: run, wallKick: kick, scramble } = g;
    const free = clamp(1-ads,0,1);
    // Stop sampling the walking bob as soon as the feet leave their stride.
    this.quiet = g.mode==='slide' || g.mode==='combatDive' || g.mode==='roll' ||
      g.mode==='wallRun' || g.mode==='scramble' ? 1 : 0;
    // Bank slightly into lateral motion. A shoulder roll is conveyed by
    // the arms and compression alone, with the horizon kept level.
    const tilt = -g.travelSide*(.018*slide + .023*dive + .014*jump)
      +g.wallSide*(.061*run-.022*kick);
    this.tilt = damp(this.tilt,clamp(tilt,-.065,.065),run||kick?14:19,dt);
    this.roll = this.tilt*free*(1-roll);
    const pull = scramble*(1-smoothstep(.29,.76,g.scramblePhase));
    this.compression = damp(this.compression,.043*diveCatch(g) + .038*rollTuck(g) +
      .014*slide + .012*wallPlant(g) + .037*pull,27,dt);
    this.dip = this.compression*free;
    this.fov = free*Math.max(3.4*slide, 3.8*dive*(1-smoothstep(.43,.76,g.divePhase)),
      2.2*roll,4.1*jump,4.8*run,5.4*kick,1.6*scramble);
    return this;
  }
}
