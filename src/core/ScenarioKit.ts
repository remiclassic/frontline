import { validateScenario, blankScenario, type Scenario, type ScenarioGoal, type ScenarioEvent, type ScenarioWave, type Victory } from '../sim/Scenario';
import type { BattlegroupId } from '../sim/Battlegroups';
import type { FactionId } from '../sim/Factions';
import type { GameMode, TimeOfDay, Weather } from '../config';

/**
 * A small kit for writing scenarios from the player's point of view: goal and event helpers and one builder that
 * puts sides, factions and tickets in west/east order and runs the result through the same validation as an import.
 * Campaign missions and the example scenarios are both written with it.
 */
export type T = 0 | 1;
export const cap = (team: T, obj: string, text?: string): ScenarioGoal => ({ team, kind: 'capture', obj, ...(text ? { text } : {}) });
export const hold = (team: T, obj: string, seconds: number, text?: string): ScenarioGoal => ({ team, kind: 'hold', obj, seconds, ...(text ? { text } : {}) });
export const destroy = (team: T, count: number, text?: string): ScenarioGoal => ({ team, kind: 'destroy', count, ...(text ? { text } : {}) });
export const elim = (team: T, count: number, text?: string): ScenarioGoal => ({ team, kind: 'eliminate', count, ...(text ? { text } : {}) });
export const survive = (team: T, seconds: number, text?: string): ScenarioGoal => ({ team, kind: 'survive', seconds, ...(text ? { text } : {}) });
export const opt = (g: ScenarioGoal): ScenarioGoal => ({ ...g, optional: true });
export const say = (at: number, text: string, team: T): ScenarioEvent => ({ at, kind: 'message', team, text });
export const wx = (at: number, weather: Weather, text: string): ScenarioEvent => ({ at, kind: 'weather', weather, text });
export const sup = (at: number, team: T, amount: number, text: string): ScenarioEvent => ({ at, kind: 'supplies', team, amount, text });
export const tix = (at: number, team: T, amount: number, text: string): ScenarioEvent => ({ at, kind: 'tickets', team, amount, text });
export const wave = (at: number, team: T, tickets: number, text: string): ScenarioWave => ({ at, team, tickets, text });

/** How a mission is won: by taking things (attack), by holding on (defend) or by grinding the enemy down (battle). */
export type Plan = 'attack' | 'defend' | 'battle';
export interface MissionDef {
  id: string; title: string; brief: string; map: string; mode?: GameMode; layer?: string;
  minutes?: number; time?: TimeOfDay; weather?: Weather; size?: number; rating: number;
  /** battlegroups and starting tickets: the player's side first, then the enemy's */
  bg: [BattlegroupId, BattlegroupId]; tickets: [number, number]; supplies?: number;
  plan: Plan; desc: string; briefing: string;
  /** goals: those of the player's side, then those of the enemy */
  goals: ScenarioGoal[]; enemy?: ScenarioGoal[];
  events?: ScenarioEvent[]; waves?: ScenarioWave[];
  /** objectives the player's side holds at the start; a defence starts holding what it defends */
  own?: string[];
}

/** Seconds an attacker must keep a defended point to win a defence. */
export const SIEGE = 90;

function victory(plan: Plan, p: T, enemyHasGoals: boolean): Victory[] {
  const e = (1 - p) as T;
  if (plan === 'attack') return [{ team: p, when: 'goals' }, { team: e, when: 'time' }, { team: p, when: 'tickets' }, { team: e, when: 'tickets' }];
  if (plan === 'defend') return [{ team: p, when: 'goals' }, ...(enemyHasGoals ? [{ team: e, when: 'goals' } as Victory] : []), { team: e, when: 'tickets' }, { team: p, when: 'tickets' }];
  return [{ team: p, when: 'tickets' }, { team: e, when: 'tickets' }];
}

/** Turn a mission written from the player's point of view into a scenario: sides, factions and tickets put west then east. */
export function build(c: { id: string; player: FactionId; enemy: FactionId; side: T }, d: MissionDef): Scenario {
  const p = c.side, e = (1 - p) as T;
  const byTeam = <X>(mine: X, theirs: X): [X, X] => (p === 0 ? [mine, theirs] : [theirs, mine]);
  // in a defence the attacker has to take the point and keep it for a while: one lucky flip does not end the battle
  const enemy = (d.enemy ?? []).map((g) => (d.plan === 'defend' && g.kind === 'capture' && !g.optional ? { ...g, kind: 'hold' as const, seconds: SIEGE, ...(g.text ? { text: `${g.text} and keep it for ${SIEGE} seconds` } : {}) } : g));
  const goals = [...d.goals, ...enemy];
  const raw = {
    ...blankScenario(),
    id: c.id ? `${c.id}-${d.id}` : d.id, name: d.title, desc: d.desc, briefing: d.briefing, rating: d.rating,
    map: d.map, layer: d.layer ?? '', mode: d.mode ?? 'conquest', playerTeam: p,
    minutes: d.minutes ?? 15, time: d.time ?? 'afternoon', weather: d.weather ?? 'clear', teamSize: d.size ?? 12,
    battlegroups: byTeam(d.bg[0], d.bg[1]), tickets: byTeam(d.tickets[0], d.tickets[1]), supplies: byTeam(d.supplies ?? 0, 0),
    factions: byTeam(c.player, c.enemy),
    goals, events: d.events ?? [], waves: d.waves ?? [],
    // a defence starts holding what it has to hold
    ...((d.own ?? (d.plan === 'defend' ? d.goals.filter((g) => g.kind === 'hold').map((g) => g.obj!) : [])).length
      ? { owners: Object.fromEntries((d.own ?? d.goals.filter((g) => g.kind === 'hold').map((g) => g.obj!)).map((o) => [o, p])) } : {}),
    victory: victory(d.plan, p, (d.enemy ?? []).some((g) => g.team === e && !g.optional)),
  };
  const { sc, errors } = validateScenario(raw);
  if (!sc) throw new Error(`bad campaign mission ${raw.id}: ${errors.join(' ')}`);
  return sc;
}

