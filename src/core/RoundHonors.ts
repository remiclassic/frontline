import type { GameMode } from '../config';
import type { Match } from '../sim/Match';
import type { ScenarioRunner } from '../sim/Scenario';
import type { Soldier } from '../sim/Soldier';
import type { FrostReport } from './FrostfallSave';

export interface RoundHonor {
  soldier: Soldier;
  title: string;
  stat: string;
}

type Metric = (s: Soldier) => number;
type Describe = (n: number, s: Soldier) => string;
type Award = (title: string | ((s: Soldier) => string), metric: Metric, describe: Describe) => void;

const banners: Partial<Record<GameMode, string>> = {
  conquest: 'Flag Bearer', aas: 'Vanguard', raas: 'Pathfinder', invasion: 'Spearhead',
  frontlines: 'Linebreaker', siege: 'Banner Bearer', breakthrough: 'Iron Vanguard',
  duel: 'Titan Guard', caches: 'Cache Hunter', mechcontrol: 'Relay Keeper',
};
const stat = (unit: string) => (n: number) => n.toLocaleString('en-US') + ' ' + unit;
const count = (unit: string) => (n: number) => n + ' ' + unit + (n === 1 ? '' : 's');
const kills = (s: Soldier) => s.kills;
const score = (s: Soldier) => s.score;
const time = (s: Soldier) => s.objectiveSeconds;

/** An authored assignment can supersede the base mode. Only consider
 * contributions by the team actually tasked with that assignment. */
function mission(runner: ScenarioRunner, award: Award) {
  award('Mission Lead', s => runner.fieldGoals.get(s) ?? 0, count('mission goal'));
  for (const goal of runner.sc.goals) {
    if (goal.optional) continue;
    const side = (value: Metric) => (s: Soldier) => runner.sc.goals.some(g =>
      !g.optional && g.kind === goal.kind && g.team === s.team) ? value(s) : 0;
    switch (goal.kind) {
      case 'transport': award('Trail Driver', side(s => runner.passengerDistance.get(s) ?? 0), stat('m with riders')); break;
      case 'recover': award('Recovery Crew', side(s => s.repair), count('repair point')); break;
      case 'rescue': award('Rescuer', side(s => s.revives), count('revive')); break;
      case 'outpost': award('Camp Builder', side(s => s.built), count('build')); break;
      case 'eliminate': award('Vanguard', side(kills), count('kill')); break;
      case 'destroy': award('Breaker', side(s => s.enemyWrecks), count('enemy wreck')); break;
    }
  }
}

function objective(m: Match, report: FrostReport | undefined, award: Award) {
  const { hunt, zombies, frontier, frostfall, player, winner } = m;
  const mode = m.battle.mode;
  if (m.scenario) mission(m.scenario, award);
  if (frostfall) {
    // A resumed run's complete totals live on its settled report.
    if (report?.value) award('Salvager', s => s === player ? report.value : 0, stat('value secured'));
    else if (winner === player.team) award('Trailblazer', s => s === player ? 1 : 0, count('extraction'));
    else if (report?.distance) award('Pathfinder', s => s === player ? report.distance : 0, stat('m travelled'));
    award('Frost Guard', s => s === player && report ? report.kills : s.kills, stat('defeated'));
  } else if (hunt) {
    award('Hunt Master', s => hunt.damageByHunter.get(s) ?? 0, stat('beast damage'));
    if (hunt.harvested) award('Hunt Master', s => s === player ? 1 : 0, count('harvest'));
  } else if (frontier) {
    award('Trailblazer', s => frontier.bankedBy.get(s) ?? 0, stat('value banked'));
    if (frontier.extracted) award('Outrider', s => s === player ? 1 : 0, count('extraction'));
  } else if (zombies) {
    award('Night Watch', kills, stat('undead slain'));
  } else if (mode === 'survival') {
    award('Last Bastion', kills, stat('raiders stopped'));
  } else if (mode === 'tdm') {
    award('Vanguard', kills, count('kill'));
  } else if (mode === 'mechclash') {
    award('Mech Ace', s => s.enemyWrecks, count('mech wreck'));
  } else if (mode === 'territory') {
    award('Land Keeper', s => s.regionsTaken, n => n + (n === 1 ? ' region taken' : ' regions taken'));
  } else if (mode === 'convoy') {
    award(s => s.team === 0 ? 'Convoy Guard' : 'Roadblock', time,
      (n, s) => n + (s.team === 0 ? 's escorting' : 's blocking'));
  } else if (mode === 'koth' || mode === 'skyfall' || mode === 'skirmish') {
    award(mode === 'koth' ? 'Hill Keeper' : mode === 'skyfall' ? 'Sky Marshal' : 'Glade Guard',
      time, n => n + 's holding ground');
  } else if (mode === 'crowns') {
    award(s => s.team === 0 ? 'Crown Breaker' : 'Crown Guard', s => s.captures, count('beacon capture'));
  } else {
    award(banners[mode] ?? 'Standard Bearer', s => s.captures, count('capture'));
  }
}

/** Like the scoreboard, honors follow individual soldiers through changes of
 * control. Career totals can span multiple bodies, so never add them here. */
export function roundHonors(m: Match, report?: FrostReport): RoundHonor[] {
  const { hunt, zombies, frontier, frostfall, player, winner } = m;
  const roster = hunt || zombies || frostfall ? m.squad :
    m.survival ? m.teams[player.team] : m.soldiers;
  // Stable tie breaks, even if the caller has reordered a view of the roster.
  const pool = roster.filter(s => s.spawnCount > 0 && !s.zombie && !s.ai?.passive)
    .sort((a, b) => b.score - a.score || Number(b.team === winner) - Number(a.team === winner)
      || a.deaths - b.deaths || a.id - b.id);
  const honors: RoundHonor[] = [];
  let lead: {metric: Metric; describe: Describe} | undefined;
  const award: Award = (title, metric, describe) => {
    if (honors.length === 3 || !pool.length) return;
    let best = 0, index = -1;
    for (const [i, s] of pool.entries()) {
      const n = metric(s);
      if (n > best && Number.isFinite(n) && Math.round(n) > 0) { best = n; index = i; }
    }
    if (index < 0) return;
    const [soldier] = pool.splice(index, 1);
    lead ??= {metric, describe};
    honors.push({ soldier, title: typeof title === 'string' ? title : title(soldier),
      stat: describe(Math.round(best), soldier) });
  };

  // The center belongs to the standout on this round's actual objective.
  objective(m, report, (...args) => { if (!honors.length) award(...args); });
  // Give an all-rounder and a teammate who kept others in play a place
  // alongside the objective leader. Never fill a spot with a zero.
  award('Field Star', score, count('point'));
  award('Lifeline', s => s.revives, count('revive'));
  award('Field Medic', s => s.healing, stat('HP healed'));
  award('Ironwright', s => s.repair, count('repair point'));
  if (!frontier) award('Quartermaster', s => s.logistics, count('supply point'));
  award('Builder', s => s.built, count('build'));
  award('Squad Leader', s => s.leadership, stat('leadership'));
  award('Trail Scout', s => s.eventsDone, count('side objective'));
  award('Point Guard', s => s.captures, count('capture'));
  award('Striker', kills, zombies ? stat('undead slain') : count('kill'));
  // Modes like convoy and hunts award no points for their primary feat.
  // Recognize additional contributors when no other specialty filled a slot.
  while (lead && honors.length < 3) {
    const before = honors.length;
    const title = hunt ? (before === 1 ? 'Pack Hunter' : 'Trail Guard') :
      before === 1 ? 'Silver Laurel' : 'Bronze Laurel';
    award(title, lead.metric, lead.describe);
    if (honors.length === before) award(title, score, count('point'));
    if (honors.length === before) break;
  }
  return honors;
}
