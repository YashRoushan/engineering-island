import { clamp, Synthesis, type AudioFrame, type Cue } from './Synthesis';
export type { AudioFrame, Cue } from './Synthesis';

const IDLE: AudioFrame = {
  speed: 0,
  throttle: 0,
  brake: 0,
  drift: false,
  boost: false,
  shore: 0.25,
  waterfall: 0,
  rain: false,
  offRoad: 0,
  paused: true,
};

/** Creates audio nodes within the entry or unmute gesture. All assets are synthesised on device. */
export class IslandAudio {
  private context?: AudioContext;
  private graph?: Synthesis;
  private enabled = false;
  private disposed = false;
  private timer?: ReturnType<typeof setTimeout>;
  private volumes = { master: 0.72, music: 0, effects: 0.8 };
  private frame = IDLE;

  private readonly visibility = () => {
    if (!this.enabled) return;
    if (document.hidden) this.hibernate();
    else void this.resume();
  };

  async enable(): Promise<boolean> {
    if (this.disposed || typeof window === 'undefined') return false;
    try {
      if (!this.context) {
        const Audio =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return false;
        this.context = new Audio({ latencyHint: 'interactive' });
        // Invoke resume during the activation gesture, before carrying out synchronous noise generation.
        const unlock = this.context.state === 'running' ? undefined : this.context.resume();
        this.graph = new Synthesis(this.context);
        document.addEventListener('visibilitychange', this.visibility);
        this.enabled = true;
        if (unlock) await unlock;
      } else this.enabled = true;
      return await this.resume();
    } catch {
      this.release();
      this.enabled = false;
      return false;
    }
  }

  async setEnabled(enabled: boolean): Promise<boolean> {
    if (enabled) return this.enable();
    this.enabled = false;
    if (this.context && !this.disposed) this.hibernate();
    return false;
  }

  private hibernate() {
    this.graph?.fadeOut();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if ((!this.enabled || document.hidden) && this.context?.state === 'running') {
        void this.context.suspend().catch(() => {});
      }
    }, 55);
  }

  private async resume() {
    clearTimeout(this.timer);
    const ctx = this.context;
    if (!ctx || !this.enabled || this.disposed || document.hidden || ctx.state === 'closed') return false;
    try {
      if (ctx.state !== 'running') await ctx.resume();
      if (ctx !== this.context || !this.enabled || document.hidden) return false;
      this.graph?.setVolumes(this.volumes.master, this.volumes.music, this.volumes.effects);
      this.graph?.resume();
      this.graph?.update(this.frame);
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  setVolumes(master: number, music: number, effects: number) {
    this.volumes = { master: clamp(master), music: clamp(music), effects: clamp(effects) };
    if (this.enabled) this.graph?.setVolumes(this.volumes.master, this.volumes.music, this.volumes.effects);
  }

  update(frame: AudioFrame) {
    this.frame = frame;
    if (this.enabled) this.graph?.update(frame);
  }
  horn() {
    if (this.ready && !this.frame.paused) this.graph?.horn();
  }
  collision(strength: number) {
    if (this.ready && !this.frame.paused) this.graph?.collision(strength);
  }
  cue(kind: Cue = 'select') {
    if (this.ready) this.graph?.cue(kind);
  }
  get ready() {
    return this.enabled && this.context?.state === 'running';
  }

  private release() {
    clearTimeout(this.timer);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility);
    this.graph?.dispose();
    this.graph = undefined;
    if (this.context && this.context.state !== 'closed') void this.context.close().catch(() => {});
    this.context = undefined;
  }

  dispose() {
    this.enabled = false;
    this.disposed = true;
    this.release();
  }
}
