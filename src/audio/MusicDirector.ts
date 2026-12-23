import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import type { WildBeast } from '../sim/WildBeast';
import type { Cue } from './WoodlandScore';

/** Match time freezes during a pause. Hold a fight through short gaps, then
 * let the drums recede before the patrol music opens back out. */
export class MusicDirector {
  private tensionUntil = 0;
  private actionUntil = 0;
  private peakUntil = 0;

  bind(m: Match) {
    this.tensionUntil = this.actionUntil = this.peakUntil = 0;
    const distance = (x: number, z: number) => (m.player.pos.x - x) ** 2 + (m.player.pos.z - z) ** 2;
    m.ev.on('shot', ({s, ox, oz}: {s: Soldier, ox: number, oz: number}) => {
      if (s.team === m.player.team || m.player.state !== 'alive') return;
      const d = distance(ox, oz);
      if (d < 38 ** 2) this.engage(m.time);
      else if (d < 88 ** 2) this.tensionUntil = Math.max(this.tensionUntil, m.time + 6);
    });
    m.ev.on('explosion', ({x, z}: {x: number, z: number}) => {
      const d = distance(x, z);
      if (d < 32 ** 2) this.engage(m.time, d < 15 ** 2);
      else if (d < 85 ** 2) this.tensionUntil = Math.max(this.tensionUntil, m.time + 7);
    });
    m.ev.on('wildCue', ({beast, cue}: {beast: WildBeast, cue: string}) => {
      if (cue !== 'fall' && distance(beast.pos.x, beast.pos.z) < 50 ** 2)
        this.engage(m.time, cue === 'swarm');
    });
  }

  private engage(time: number, intense = false) {
    if (intense) this.peakUntil = time + 5;
    this.actionUntil = time + 9;
    this.tensionUntil = time + 17;
  }

  cue(game: Game): Cue {
    const { state, match: m } = game;
    if (state === 'menu') {
      if (game.ui.onAtlas || game.visit) return 'atlas';
      if (!game.camp || game.camp.atWarTable) return 'menu';
      return game.audio.night ? 'night' : 'camp';
    }
    if (!m || state === 'paused' || state === 'loading' || state === 'editor') return 'quiet';
    const p = m.player;
    if (m.over || state === 'results')
      return m.winner < 0 ? 'draw' : m.winner === p.team ? 'win' : 'loss';
    if (state === 'deploy' || m.drop?.phase === 'aboard') {
      this.tensionUntil = this.actionUntil = this.peakUntil = 0;
      return 'deploy';
    }
    if (m.zombies) {
      const z = m.zombies;
      if (z.phase === 'escape') return 'frenzy';
      if (z.phase !== 'wave') return 'hollow';
      return z.frenzy > 0 || p.state === 'down' || (z.wave === z.waves && z.left <= 12) ? 'frenzy' : 'horde';
    }
    if (state === 'command') return m.objectives.some(o => o.contested) ? 'active' : 'tension';
    if (p.state !== 'alive' || m.opts.training) return 'field';

    const t = m.time;
    const contested = m.objectives.some(o => o.contested &&
      (p.pos.x - o.def.x) ** 2 + (p.pos.z - o.def.z) ** 2 < (o.def.r + 12) ** 2);
    const hunt = m.hunt;
    const hunted = hunt?.state === 'attack' || hunt?.state === 'windup' || hunt?.state === 'pursue';
    const danger = p.suppress > .14 || t - p.lastHurtT < 1.5;
    if (m.frontier?.evac || danger || contested || hunted || t - p.lastShotT < .8 || m.drop?.phase === 'gliding') {
      this.engage(t, m.frontier?.evac || p.suppress > .55 || (danger && (p.hp < 40 || contested)) ||
        (hunted && hunt.phase === 3) || m.duration - t < 45);
    }
    return t < this.peakUntil ? 'crisis' : t < this.actionUntil ? 'active' : t < this.tensionUntil ? 'tension' : 'field';
  }
}
