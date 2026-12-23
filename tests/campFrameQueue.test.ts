import { expect, it, vi } from 'vitest';
import { CampFrameQueue } from '../src/render/CampFrameQueue';

function fixture() {
  const frames = new CampFrameQueue();
  const draw = vi.fn();
  const fences: ReturnType<typeof Promise.withResolvers<void>>[] = [];
  const queue = {onSubmittedWorkDone() {
    const fence = Promise.withResolvers<void>();
    fences.push(fence);
    return fence.promise;
  }} as GPUQueue;
  return {frames, draw, queue, fences};
}

it('allows double buffering and resumes on the next RAF after completion', async () => {
  const {frames, draw, queue, fences} = fixture();
  for (const t of [0, 8, 16, 24]) frames.run(queue, t, draw);
  expect(draw).toHaveBeenCalledTimes(2);
  fences[0].resolve();
  await Promise.resolve();
  frames.run(queue, 32, draw);
  expect(draw).toHaveBeenCalledTimes(3);
});

it('ignores stale completions on reentry and bypasses non-WebGPU scenes', async () => {
  const {frames, draw, queue, fences} = fixture();
  frames.run(queue, 0, draw);
  frames.run(undefined, 8, draw);
  frames.run(queue, 16, draw);
  frames.run(queue, 24, draw);
  fences[0].resolve();
  await Promise.resolve();
  frames.run(queue, 32, draw);
  expect(draw).toHaveBeenCalledTimes(4);
  fences[1].reject(new Error('device lost'));
  await Promise.resolve();
  frames.run(queue, 40, draw);
  expect(draw).toHaveBeenCalledTimes(5);
});

it('recovers if Chrome stops acknowledging submissions', () => {
  const {frames, draw, queue} = fixture();
  for (const t of [0, 8, 16, 100]) frames.run(queue, t, draw);
  expect(draw).toHaveBeenCalledTimes(3);
});
