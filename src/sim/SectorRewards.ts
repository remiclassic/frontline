import type { Match, Objective } from './Match';

export const paths = ['Vanguard', 'Commander', 'Scout'] as const;
export type Path = typeof paths[number];

/** Earn once per advance. A sector won during deployment waits for the next life. */
export class SectorRewards {
  readonly ranks = { Vanguard: 0, Commander: 0, Scout: 0 };
  private secured = new Set<number>();
  private queue: Objective[] = [];
  get pending() { return this.queue[0]; }
  get protection() { return this.ranks.Vanguard * 7; }
  get squadHealing() { return this.ranks.Commander * 2; }
  get recovery() { return this.ranks.Scout * 25; }

  constructor(private m: Match) {
    m.ev.on('capture', ({obj, team}: {obj: Objective; team: number}) => {
      if (team !== 0 || this.secured.has(obj.idx) || obj.idx === m.chain.at(-1)) return;
      this.secured.add(obj.idx);
      this.queue.push(obj);
    });
  }

  choose(path: Path) {
    const m = this.m, p = m.player;
    if (m.over || p.state !== 'alive' || p.team !== 0 || !this.queue.shift()) return false;
    this.ranks[path]++;
    if (path === 'Vanguard') p.hp = Math.min(100, p.hp + 30);
    if (path === 'Commander') m.ai.recruitCompanion();
    if (path === 'Scout') {
      p.stamina = 1;
      p.winded = false;
    }
    return true;
  }

  tick(dt: number) {
    const m = this.m, p = m.player;
    if (p.team !== 0 || p.state !== 'alive') return;
    if (this.squadHealing) {
      for (const ally of m.squad) {
        if (ally !== p && ally.state === 'alive' && ally.hp < 100 && p.dist2(ally) <= 18 ** 2)
          ally.hp = Math.min(100, ally.hp + this.squadHealing * dt);
      }
    }
    if (this.recovery) {
      const bonus = dt * this.recovery / 100;
      if (m.signature && m.signature.readyAt > m.time) m.signature.readyAt -= bonus;
      for (const id in m.powers) {
        const use = m.powers[id as keyof typeof m.powers];
        if (use && use.readyAt > m.time) use.readyAt -= bonus;
      }
    }
  }
}
