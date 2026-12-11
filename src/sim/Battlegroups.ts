import { SQUAD_TEMPLATES, type ClassId } from '../config';
import type { VehicleType } from './Vehicle';

export type BattlegroupId = 'combined' | 'light' | 'mechanized' | 'armored' | 'airmobile' | 'logistics' | 'recon';

/**
 * A battlegroup is how a side is organised for one battle: which roles its squads are built from, which vehicles it
 * parks in the map's vehicle bays, how much its supply trucks carry and how many tickets it starts with.
 * Combined arms is the original force, so battles without a battlegroup set play exactly as before.
 */
export interface Battlegroup {
  id: BattlegroupId;
  name: string;
  short: string;
  desc: string;
  /** three squad templates; squads cycle through them */
  templates: ClassId[][];
  /** what each map vehicle bay holds instead; null leaves the bay empty. Only ground vehicles are exchanged. */
  swap: Partial<Record<VehicleType, VehicleType | null>>;
  /** multiplier for supply truck cargo */
  cargo: number;
  /** multiplier for starting tickets; lighter forces get more to make up for less armour */
  tickets: number;
  /** extra construction supplies in every outpost the side builds */
  fobBonus: number;
}

/** Rough fighting value of each vehicle, used to keep battlegroups balanced and shown in the selector. */
export const VEHICLE_VALUE: Record<VehicleType, number> = { rover: 2, apc: 6, truck: 2, atv: 1, medic: 3, tank: 10, heli: 7, boat: 4 };

export const BATTLEGROUPS: Record<BattlegroupId, Battlegroup> = {
  combined: { id: 'combined', name: 'Combined Arms', short: 'Combined', desc: 'A bit of everything: the standard force.', templates: SQUAD_TEMPLATES, swap: {}, cargo: 1, tickets: 1, fobBonus: 0 },
  light: {
    id: 'light', name: 'Light Infantry', short: 'Light', desc: 'Large rifle squads and few vehicles. More reinforcements to make up for it.',
    templates: [['leader', 'rifleman', 'medic', 'rifleman', 'marksman', 'support', 'rifleman', 'engineer', 'rifleman'], ['leader', 'rifleman', 'medic', 'scout', 'rifleman', 'support', 'rifleman', 'marksman', 'medic'], ['leader', 'medic', 'rifleman', 'support', 'rifleman', 'engineer', 'rifleman', 'scout', 'rifleman']],
    swap: { tank: 'rover', apc: 'atv' }, cargo: 1, tickets: 1.2, fobBonus: 0,
  },
  mechanized: {
    id: 'mechanized', name: 'Mechanized', short: 'Mech', desc: 'Infantry riding armoured carriers. Every transport is an armoured vehicle.',
    templates: [['leader', 'medic', 'crewman', 'rifleman', 'support', 'engineer', 'rifleman', 'marksman', 'rifleman'], ['leader', 'medic', 'rifleman', 'crewman', 'support', 'rifleman', 'engineer', 'rifleman', 'scout'], ['leader', 'medic', 'engineer', 'rifleman', 'support', 'crewman', 'rifleman', 'marksman', 'rifleman']],
    swap: { rover: 'apc', tank: 'apc', atv: 'rover' }, cargo: 1, tickets: 1, fobBonus: 0,
  },
  armored: {
    id: 'armored', name: 'Armored', short: 'Armor', desc: 'Tanks in place of light transports. Small squads of crews and engineers, fewer reinforcements.',
    templates: [['leader', 'crewman', 'engineer', 'medic', 'crewman', 'rifleman', 'support', 'rifleman', 'engineer'], ['leader', 'crewman', 'medic', 'engineer', 'crewman', 'support', 'rifleman', 'marksman', 'rifleman'], ['leader', 'engineer', 'crewman', 'medic', 'support', 'crewman', 'rifleman', 'rifleman', 'scout']],
    swap: { rover: 'tank', atv: 'apc', medic: 'apc' }, cargo: 1, tickets: 0.85, fobBonus: 0,
  },
  airmobile: {
    id: 'airmobile', name: 'Air Mobile', short: 'Air', desc: 'Light, fast and spread out: scouts, quads and helicopters where the map has them.',
    templates: [['leader', 'scout', 'medic', 'rifleman', 'marksman', 'support', 'rifleman', 'engineer', 'scout'], ['leader', 'medic', 'scout', 'rifleman', 'support', 'rifleman', 'marksman', 'rifleman', 'medic'], ['leader', 'medic', 'rifleman', 'scout', 'engineer', 'support', 'rifleman', 'marksman', 'rifleman']],
    swap: { tank: 'atv', apc: 'rover', truck: 'atv' }, cargo: 1, tickets: 1.15, fobBonus: 0,
  },
  logistics: {
    id: 'logistics', name: 'Logistics and Support', short: 'Logistics', desc: 'Engineers, extra supply trucks and fuller loads. Outposts start better stocked.',
    templates: [['leader', 'engineer', 'support', 'medic', 'rifleman', 'engineer', 'rifleman', 'support', 'marksman'], ['leader', 'support', 'medic', 'engineer', 'rifleman', 'rifleman', 'engineer', 'scout', 'rifleman'], ['leader', 'medic', 'engineer', 'support', 'rifleman', 'marksman', 'rifleman', 'engineer', 'rifleman']],
    swap: { tank: 'apc', atv: 'truck' }, cargo: 1.5, tickets: 1.05, fobBonus: 100,
  },
  recon: {
    id: 'recon', name: 'Reconnaissance', short: 'Recon', desc: 'Scouts and marksmen in quads and light transports. Sees the enemy first.',
    templates: [['leader', 'scout', 'marksman', 'medic', 'rifleman', 'scout', 'support', 'rifleman', 'engineer'], ['leader', 'marksman', 'scout', 'medic', 'rifleman', 'support', 'scout', 'rifleman', 'rifleman'], ['leader', 'scout', 'medic', 'marksman', 'engineer', 'rifleman', 'support', 'scout', 'rifleman']],
    swap: { tank: 'rover', apc: 'atv' }, cargo: 1, tickets: 1.15, fobBonus: 0,
  },
};
export const BATTLEGROUP_IDS = Object.keys(BATTLEGROUPS) as BattlegroupId[];
export const bgOf = (id: string | undefined): Battlegroup => BATTLEGROUPS[(id as BattlegroupId)] ?? BATTLEGROUPS.combined;

/** The vehicles a battlegroup parks in the given bays. Aircraft and boats keep their bays (they need pads and water). */
export function battlegroupSpawns<T extends { team: number; type: string }>(spawns: T[], bgs: [Battlegroup, Battlegroup]): T[] {
  const out: T[] = [];
  for (const sp of spawns) {
    const t = sp.type as VehicleType;
    if (t === 'heli' || t === 'boat') { out.push(sp); continue; }
    const bg = bgs[sp.team] ?? BATTLEGROUPS.combined;
    const to = t in bg.swap ? bg.swap[t] : t;
    if (to) out.push(to === t ? sp : { ...sp, type: to });
  }
  return out;
}

/** Total vehicle value a side would field: for the selector, and the balance test. */
export function forceValue(spawns: { team: number; type: string }[], team: number) {
  return spawns.reduce((a, s) => a + (s.team === team ? VEHICLE_VALUE[s.type as VehicleType] ?? 0 : 0), 0);
}
