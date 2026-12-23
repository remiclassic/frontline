import { CLASSES, MAX_SQUAD_SIZE } from '../config';
import type { Match, Objective } from './Match';
import type { Soldier } from './Soldier';

/** Volunteers retain their lives and stats, and inherit the player's standing order. */
export class Companions {
  private earned = new Set<string>();
  private pending = 0;
  private retryAt = 0;

  constructor(private m: Match) {
    m.ev.on('capture', ({ obj, team }: { obj: Objective; team: number }) => {
      const id = obj.def.id;
      if (team !== 0 || (id !== 'B' && id !== 'D') || this.earned.has(id)) return;
      this.earned.add(id);
      this.recruit();
    });
  }

  recruit() {
    const { squad, teams, player } = this.m;
    if (squad.length + this.pending >= Math.min(MAX_SQUAD_SIZE, teams[player.team].length)) return false;
    this.pending++;
    this.update();
    return true;
  }

  update() {
    const m = this.m;
    if (!this.pending || m.time < this.retryAt || m.commanding) return;
    this.retryAt = m.time + 1;
    // Manual squad changes can fill a vacancy while the volunteer is busy.
    this.pending = Math.min(this.pending, MAX_SQUAD_SIZE - m.squad.length);
    if (!this.pending) return;
    const p = m.player;
    let best: Soldier | undefined, cost = Infinity;
    for (const s of m.teams[p.team]) {
      if (!s.ai || s.ai.passive || s.squad === p.squad || s.state !== 'alive' || s.vehicle ||
          s.dragging || s.climbing || s.airborne || s.ai.assist || m.tasks.jobs.has(s) ||
          m.colossus?.riding(s) || m.commanders[p.team]?.orders[s.squad]) continue;
      // Prefer nearby missing specialties, especially a first medic. Leave
      // other squads' leaders in place when a comparable volunteer is free.
      const duplicate = m.squad.some(q => q.cls === s.cls);
      const score = Math.sqrt(s.dist2(p)) + (duplicate ? 25 : s.cls === 'medic' ? -40 : 0)
        + (m.squads[p.team][s.squad]?.leader === s ? 35 : 0);
      if (score < cost) { cost = score; best = s; }
    }
    if (!best?.ai || m.moveSoldier(best, p.squad)) return;
    this.pending--;
    best.ai.thinkT = 0;
    best.ai.diversion = undefined;
    best.ai.rogue = false;
    m.notice(`${best.name} · ${CLASSES[best.cls].name} joined your squad`, true);
  }
}
