/** Sample the world queue once per completion instead of fencing every draw.
 * At high refresh rates several frames can be in flight without a stall.
 * Only defer redundant draws if a fence is still pending after 25 ms.
 */
export class ForestFrameQueue {
  private active?: { queue: GPUQueue; since: number; draws: number };

  run(queue: GPUQueue | undefined, now: number, draw: () => void) {
    const active = this.active;
    if (!queue) {
      this.active = undefined;
      draw();
      return;
    }
    if (active && active.queue === queue && now - active.since < 100) {
      if (active.draws >= 3 && now - active.since >= 25) return;
      draw();
      active.draws++;
      return;
    }
    draw();
    // A late fence or replaced device must never strand the renderer.
    const sample = this.active = { queue, since: now, draws: 1 };
    const finish = () => {
      if (this.active === sample) this.active = undefined;
    };
    queue.onSubmittedWorkDone().then(finish, finish);
  }
}
