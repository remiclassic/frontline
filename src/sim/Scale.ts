/**
 * Battle scale: everything that changes with the number of soldiers a side.
 *
 * One table drives squad layout, tickets, vehicles, spawn room, capture rules and the simulation and rendering
 * budgets, so a 6 v 6 skirmish and a 50 v 50 battle are the same game at different sizes.
 */
export interface VehicleSpawnLike { team: number; type: string; x: number; z: number; yaw: number }

export interface ScalePlan {
  size: number;
  label: string;
  /** not offered as a recommended preset until a real benchmark on this device supports it */
  experimental: boolean;
  /** soldiers in one squad */
  squadSize: number;
  /** starting tickets and survival waves are multiplied by this */
  ticketMul: number;
  /** below 1: one vehicle of each kind only; above 1: that share of extra unarmed transports */
  vehicleMul: number;
  /** how much wider soldiers spread when they deploy */
  spawnSpread: number;
  /** head-count advantage needed for full capture speed */
  capDivisor: number;
  /** AI thinking interval multiplier for soldiers near the player / far from the player */
  thinkNear: number;
  thinkFar: number;
  /** distance within which soldiers are drawn with the full articulated rig */
  rigRange: number;
  /** distance beyond which soldiers are not drawn at all */
  drawRange: number;
}

export const BATTLE_SIZES = [6, 12, 20, 32, 50];
/** every size a saved configuration may hold (8 and 16 predate the presets above) */
export const ALL_SIZES = [4, 6, 8, 12, 16, 20, 32, 50];
export const EXPERIMENTAL_ABOVE = 20;

export function scaleFor(size: number): ScalePlan {
  const n = Math.max(2, Math.min(64, Math.round(size)));
  const big = n > EXPERIMENTAL_ABOVE;
  return {
    size: n,
    label: n <= 6 ? 'Skirmish' : n <= 12 ? 'Standard' : n <= 20 ? 'Large' : n <= 32 ? 'Very large' : 'Massive',
    experimental: big,
    squadSize: n === 4 ? 4 : n <= 6 ? 3 : n <= 20 ? 4 : 6,
    ticketMul: n <= 20 ? 1 : Math.round((n / 20) * 4) / 4,
    vehicleMul: n <= 6 ? 0.5 : n <= 20 ? 1 : n <= 32 ? 1.25 : 1.5,
    spawnSpread: n <= 12 ? 1 : n <= 20 ? 1.2 : n <= 32 ? 1.5 : 1.9,
    capDivisor: Math.max(1, n / 12),
    thinkNear: n <= 20 ? 1 : n <= 32 ? 1.25 : 1.5,
    thinkFar: n <= 12 ? 1 : n <= 20 ? 1.3 : n <= 32 ? 1.8 : 2.4,
    rigRange: n <= 20 ? 62 : n <= 32 ? 48 : 38,
    drawRange: 230,
  };
}

/** Soldiers and squads for one side. The last squad may be short. */
export function squadCount(size: number) { return Math.ceil(size / scaleFor(size).squadSize); }

const EXTRA_OK = new Set(['rover', 'truck', 'atv', 'medic']);

/**
 * The vehicles fielded at this battle size. Small battles keep one of each kind from each side's pool; large ones
 * add extra unarmed transports parked beside the originals.
 */
export function scaleVehicles<T extends VehicleSpawnLike>(spawns: T[], plan: ScalePlan, blocked: (x: number, z: number) => boolean = () => false): T[] {
  if (plan.vehicleMul === 1) return spawns.slice();
  const out: T[] = [];
  for (const team of [0, 1]) {
    const mine = spawns.filter((s) => s.team === team);
    if (plan.vehicleMul < 1) {
      // one of every kind the map offers, so no vehicle type disappears from a small battle; only duplicates go
      const seen = new Set<string>();
      for (const sp of mine) if (!seen.has(sp.type)) { seen.add(sp.type); out.push(sp); }
      continue;
    }
    out.push(...mine);
    let extra = Math.round(mine.length * (plan.vehicleMul - 1));
    const donors = mine.filter((s) => EXTRA_OK.has(s.type));
    for (let i = 0; extra > 0 && donors.length && i < donors.length * 3; i++) {
      const d = donors[i % donors.length], ring = 1 + Math.floor(i / donors.length);
      // park beside the original, on whichever side is free
      const sx = Math.cos(d.yaw), sz = -Math.sin(d.yaw);
      for (const side of [1, -1]) {
        const x = d.x + sx * side * 6.5 * ring, z = d.z + sz * side * 6.5 * ring;
        if (blocked(x, z) || out.some((q) => Math.hypot(q.x - x, q.z - z) < 5.5)) continue;
        out.push({ ...d, x, z });
        extra--;
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------- recommendations from real benchmarks

export interface MeasuredRun { teamSize: number; visible: boolean; fps: { avg: number; low1: number } }
export type SizeStatus = 'recommended' | 'playable' | 'too-slow' | 'unmeasured';
export interface SizeAdvice { size: number; status: SizeStatus; note: string }

/**
 * Which battle sizes this device has earned. Only benchmark runs that were actually on screen count: a hidden tab
 * has no real frame rate, and an estimate is never treated as a measurement.
 */
export function sizeAdvice(size: number, runs: MeasuredRun[]): SizeAdvice {
  const mine = runs.filter((r) => r.teamSize === size && r.visible && r.fps.avg > 0);
  if (!mine.length) return { size, status: 'unmeasured', note: scaleFor(size).experimental ? 'Experimental. Not benchmarked on this device yet: run the full suite in Settings.' : 'Not benchmarked on this device yet.' };
  const avg = Math.min(...mine.map((r) => r.fps.avg)), low = Math.min(...mine.map((r) => r.fps.low1));
  const got = `Measured here: ${Math.round(avg)} fps average, ${Math.round(low)} fps 1% low (worst of ${mine.length} map${mine.length === 1 ? '' : 's'}).`;
  if (avg >= 50 && low >= 30) return { size, status: 'recommended', note: got };
  if (avg >= 30 && low >= 18) return { size, status: 'playable', note: got + ' Playable; lower the quality preset for a smoother battle.' };
  return { size, status: 'too-slow', note: got + ' Too slow to recommend on this device.' };
}
