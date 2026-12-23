import { world, seed, cleanup, run, sane } from './harness';
import { validateScenario, scenarioBattle, checkAgainstMap, type Scenario } from '../src/sim/Scenario';
import { Match } from '../src/sim/Match';
import { MAPS } from '../src/world/maps';

/**
 * Everything a built-in scenario has to get right, as a list of problems (empty = fine):
 * it is clean data, names objectives its battlefield has, no capture goal is done before the battle starts,
 * a defence starts out holding what it defends, Advance and Secure goals are the next points in the attacker's chain,
 * and the battle starts and runs for a while without anything going wrong.
 */
export function scenarioProblems(sc: Scenario, seconds = 20): string[] {
  const out: string[] = [], id = sc.id;
  const again = validateScenario(JSON.parse(JSON.stringify(sc)));
  if (again.errors.length || again.warnings.length) out.push(`${id}: validation ${[...again.errors, ...again.warnings].join(' ')}`);
  if (JSON.stringify(again.sc) !== JSON.stringify(sc)) out.push(`${id}: changes when validated again`);
  out.push(...checkAgainstMap(sc, MAPS[sc.map].objectives.map((o) => o.id)).map((x) => `${id}: ${x}`));
  seed(id.length * 31 + sc.minutes);
  const w = world(sc.map);
  const m = new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: scenarioBattle(sc), scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn);
  const own = (obj: string) => m.objectives.find((o) => o.def.id === obj)?.owner;
  m.update(0.05);
  sc.goals.forEach((g, i) => { if (g.kind === 'capture' && m.scenario!.goals[i].done) out.push(`${id}: capture ${g.obj} is done at the start`); });
  const defence = sc.victory[0].when === 'goals' && sc.goals.some((g) => g.team !== sc.playerTeam && !g.optional);
  if (defence) for (const g of sc.goals.filter((q) => q.kind === 'hold' && q.team === sc.playerTeam)) if (own(g.obj!) !== sc.playerTeam) out.push(`${id}: defence does not start holding ${g.obj}`);
  if (sc.mode === 'aas') {
    // the attacker's chain runs from its own end; its required captures must be the next points along it
    const chain = m.chain.map((i) => m.objectives[i]), t = sc.playerTeam, mine = t === 0 ? chain : [...chain].reverse();
    const next = mine.filter((o) => o.owner !== t).slice(0, sc.goals.filter((g) => g.team === t && g.kind === 'capture' && !g.optional).length).map((o) => o.def.id);
    for (const g of sc.goals.filter((q) => q.team === t && q.kind === 'capture' && !q.optional)) if (!next.includes(g.obj!)) out.push(`${id}: Advance and Secure goal ${g.obj} is not next in the chain (${next.join(',')})`);
  }
  run(m, seconds, 0.1);
  const bad = sane(m);
  if (bad) out.push(`${id}: ${bad}`);
  if (m.over) out.push(`${id}: over after ${seconds} s (${m.endReason})`);
  cleanup(w, m);
  return out;
}
