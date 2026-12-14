import loop from './titan.mp4?url';

/** Keep the still until a decoded frame is available. Never block deployment on autoplay. */
export class MarchBackdrop {
  private motion = matchMedia('(prefers-reduced-motion: reduce)');
  private running = false;
  private allowed = false;
  private listeners = new AbortController();

  constructor(private video: HTMLVideoElement) {
    video.muted = true;
    const options = { signal: this.listeners.signal };
    video.addEventListener('playing', () => {
      if (this.running) video.classList.add('ready');
    }, options);
    video.addEventListener('error', () => video.classList.remove('ready'), options);
    const refresh = () => this.sync(this.allowed);
    document.addEventListener('visibilitychange', refresh, options);
    this.motion.addEventListener('change', refresh, options);
  }

  sync(allowed: boolean) {
    this.allowed = allowed;
    const play = allowed && !document.hidden && !this.motion.matches;
    if (play === this.running) return;
    this.running = play;
    if (!play) {
      this.video.pause();
      this.video.classList.remove('ready');
      return;
    }
    if (!this.video.src) this.video.src = loop;
    void this.video.play().catch(() => { /* Autoplay blocked. Keep the camp still. */ });
  }

  dispose() {
    this.listeners.abort();
    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();
  }
}
