import { world, seed, cleanup } from '../tests/harness';
import { Match } from '../src/sim/Match';
import { scenarioBattle, type Scenario } from '../src/sim/Scenario';

/** AI-only play of one scenario; shared by `npm run missions` and the tests. */
const DT = 0.1;
export interface MissionRun { id: string; set: string; seed: number; result: 'win' | 'loss' | 'draw' | 'undecided'; reason: string; minutes: number; goals: [number, number]; optional: [number, number]; tickets: [number, number]; }

/** One mission, one seed: the same arguments always give the same run. */
export function playMission(sc: Scenario, sd: number, set = ''): MissionRun {
  seed(sd);
  // a fresh battlefield each time: a cached one keeps the cover and wrecks of earlier battles
  const w = world(sc.map, undefined, true);
  const m = new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: scenarioBattle(sc), scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn);
  // the player's squad would otherwise trail a player who never deploys: hand it to the commander like the rest
  m.setCommanding(true);
  const steps = (sc.minutes * 60) / DT + 20;
  for (let i = 0; i < steps && !m.over; i++) m.update(DT);
  const p = sc.playerTeam, [goals, optional] = m.scenario!.tally(p);
  const run: MissionRun = {
    id: sc.id, set, seed: sd, result: !m.over ? 'undecided' : m.winner === p ? 'win' : m.winner < 0 ? 'draw' : 'loss', reason: m.over ? m.endReason : 'Time',
    minutes: Math.round((m.time / 60) * 10) / 10, goals, optional, tickets: [Math.round(m.tickets[p]), Math.round(m.tickets[1 - p])],
  };
  cleanup(w, m);
  return run;
}

