/** Avoid adding latency when Chrome is still processing two full scene draws.
 * Three continues scheduling RAFs. Use the latest timestamp when drawing again. */
export class CampFrameQueue {
  private current?: {queue: GPUQueue; pending: number; since: number};

  run(queue: GPUQueue | undefined, now: number, draw: () => void) {
    if (!queue) {
      this.current = undefined;
      draw();
      return;
    }

    let batch = this.current;
    // A lost device or a late browser notification must not strand the loop.
    // A fresh record also isolates callbacks from an earlier camp session.
    if (!batch || batch.queue !== queue || now - batch.since >= 100) {
      batch = this.current = {queue, pending: 0, since: now};
    }
    if (batch.pending >= 2) return;
    draw();
    if (batch.pending++ === 0) batch.since = now;
    const finish = () => {
      batch.pending--;
      batch.since = performance.now();
    };
    queue.onSubmittedWorkDone().then(finish, finish);
  }
}
