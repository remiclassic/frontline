import { describe, test, expect, vi } from 'vitest';
import { world, match, run, cleanup, seed } from './harness';

describe('first HQ deployment', () => {
  test.each([0,1])('team %i starts in view and moves off with the player', team => {
    const w = world('valley');
    seed(212 + team);
    const m = match(w, { teamSize:12, vehicles:true }, { team });
    try {
      const p = m.player, tickets = m.tickets[team];
      expect(m.deployPlayer('hq')).toBe(true);
      const mates = m.squad.filter(s=>s.ai);
      expect(mates.length).toBeGreaterThanOrEqual(3);
      for (const s of mates) {
        expect(s.spawnCount).toBe(1);
        const d = s.pos.clone().sub(p.pos);
        const forward = -d.x*Math.sin(p.yaw)-d.z*Math.cos(p.yaw);
        const side = d.x*Math.cos(p.yaw)-d.z*Math.sin(p.yaw);
        expect(forward).toBeGreaterThan(3);
        expect(Math.abs(side)).toBeLessThan(.85*forward);
        expect(Math.abs(side)).toBeGreaterThan(1);
        expect(m.nav.isBlocked(s.pos.x,s.pos.z)).toBe(false);
        expect(m.squad.every(q=>s===q||s.dist2(q)>1.6**2)).toBe(true);
      }
      expect(m.tickets[team]).toBe(tickets);
      const start = mates.map(s=>s.pos.clone());
      run(m,1);
      expect(mates.some((s,i)=>s.pos.distanceTo(start[i])>.5)).toBe(true);
      run(m,3.5);
      expect(mates.every(s=>s.ai!.opening!.until < m.time)).toBe(true);
      const positions = mates.map(s=>s.pos.clone());
      expect(m.deployPlayer('hq')).toBe(true);
      mates.forEach((s,i)=>expect(s.pos.equals(positions[i])).toBe(true));
    } finally { cleanup(w,m); }
  });

  test('blocked formation falls back to normal delayed spawns', () => {
    const w = world('valley'), m = match(w);
    const blocked = vi.spyOn(w.col,'raycast').mockReturnValue(true);
    try {
      expect(m.deployPlayer('hq')).toBe(true);
      expect(m.squad.filter(s=>s.ai).every(s=>!s.spawnCount)).toBe(true);
    } finally { blocked.mockRestore(); cleanup(w,m); }
  });
});
