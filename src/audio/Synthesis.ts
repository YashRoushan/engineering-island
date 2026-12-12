export type Cue = 'select' | 'discover' | 'count' | 'finish';
export interface AudioFrame {
  speed: number;
  throttle: number;
  brake: number;
  drift: number | boolean;
  boost: number | boolean;
  shore: number;
  waterfall: number;
  rain: boolean;
  offRoad: number;
  paused: boolean;
}
export function clamp(v: number | boolean) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
}

const SCORE = [
  [62, 69, 0, 72],
  [65, 0, 69, 0],
  [60, 67, 71, 0],
  [64, 0, 67, 0],
  [65, 69, 72, 0],
  [62, 0, 69, 0],
  [67, 71, 0, 74],
  [65, 0, 64, 0],
] as const;
const BASS = [50, 53, 48, 52, 53, 50, 55, 53] as const;
const BEAT = 60 / 78;
const SHIFT_SPEEDS = [8, 14, 21, 28, 35];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const smooth = (p: AudioParam, value: number, now: number, time = 0.08) =>
  p.setTargetAtTime(value, now, time);
type Source = OscillatorNode | AudioBufferSourceNode;
type Layer = { gain: GainNode; filter: BiquadFilterNode };

/** Original D Dorian score, motor instrument and Atlantic ambience. All share one context and a limiter. */
export class Synthesis {
  private readonly master: GainNode;
  private readonly effects: GainNode;
  private readonly music: GainNode;
  private readonly table: AudioBuffer;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: Source[] = [];
  private readonly voices = new Set<Source>();
  private readonly motor: OscillatorNode;
  private readonly motorGain: GainNode;
  private readonly motorFilter: BiquadFilterNode;
  private readonly exhaust: Layer;
  private readonly tyres: Layer;
  private readonly wind: Layer;
  private readonly surf: Layer;
  private readonly falls: Layer;
  private readonly rush: Layer;
  private readonly rain: Layer;
  private readonly rolling: Layer;
  private gear = 0;
  private musicLevel = 0;
  private nextBeat = 0;
  private step = 0;
  private lastHorn = -10;
  private lastHit = -10;
  private elapsed = 0;
  private lastFrame = -1;

  constructor(private readonly ctx: AudioContext) {
    this.master = this.gain(0);
    const limiter = this.track(ctx.createDynamicsCompressor());
    limiter.threshold.value = -13;
    limiter.knee.value = 12;
    limiter.ratio.value = 4;
    limiter.attack.value = 0.008;
    limiter.release.value = 0.22;
    this.master.connect(limiter).connect(ctx.destination);
    this.effects = this.gain(1, this.master);
    this.music = this.gain(0, this.master);
    const n = Math.round(4 * ctx.sampleRate);
    this.table = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = this.table.getChannelData(0);
    let seed = 14811;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      data[i] = (seed >>> 0) / 2147483648 - 1;
    }
    this.motorGain = this.gain(0, this.effects);
    this.motorFilter = this.track(ctx.createBiquadFilter());
    this.motorFilter.type = 'lowpass';
    this.motorFilter.frequency.value = 210;
    this.motorFilter.connect(this.motorGain);
    this.motor = this.track(ctx.createOscillator());
    const wave = Float32Array.of(0, 0.5, 0.42, 0.24, 0.13, 0.14, 0.06, 0.055, 0.04);
    this.motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(wave.length), wave));
    this.motor.frequency.value = 32;
    this.motor.connect(this.motorFilter);
    this.motor.start();
    this.sources.push(this.motor);
    this.exhaust = this.noise('lowpass', 110, 0.7, -0.05, 0);
    this.tyres = this.noise('bandpass', 1250, 3.3, 0, 0.7);
    this.wind = this.noise('lowpass', 860, 0.6, -0.34, 1.3);
    this.surf = this.noise('lowpass', 620, 0.8, 0.52, 2.2);
    this.falls = this.noise('highpass', 570, 0.6, -0.5, 3.1);
    this.rush = this.noise('bandpass', 850, 0.7, 0.12, 1.8);
    this.rain = this.noise('highpass', 2350, 0.4, -0.12, 2.56);
    this.rolling = this.noise('bandpass', 480, 0.9, 0.08, 3.5);
  }

  private track<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }
  private gain(volume: number, dest?: AudioNode) {
    const g = this.track(this.ctx.createGain());
    g.gain.value = volume;
    if (dest) g.connect(dest);
    return g;
  }

  private noise(type: BiquadFilterType, frequency: number, q: number, pan: number, offset: number): Layer {
    const src = this.track(this.ctx.createBufferSource());
    src.buffer = this.table;
    src.loop = true;
    const filter = this.track(this.ctx.createBiquadFilter());
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.gain(0);
    src.connect(filter).connect(gain);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const stereo = this.track(this.ctx.createStereoPanner());
      stereo.pan.value = pan;
      gain.connect(stereo).connect(this.effects);
    } else gain.connect(this.effects);
    src.start(0, offset);
    this.sources.push(src);
    return { gain, filter };
  }

  setVolumes(master: number, music: number, effects: number) {
    const t = this.ctx.currentTime;
    this.musicLevel = music;
    smooth(this.master.gain, 0.95 * master ** 1.6, t, 0.035);
    smooth(this.effects.gain, effects ** 1.6, t, 0.035);
    smooth(this.music.gain, music ** 1.6, t, 0.07);
  }
  resume() {
    this.lastFrame = -1;
    this.nextBeat = this.ctx.currentTime + 0.12;
  }
  fadeOut() {
    smooth(this.master.gain, 0, this.ctx.currentTime, 0.01);
  }

  update(f: AudioFrame) {
    if (this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (this.lastFrame >= 0 && t - this.lastFrame < 0.04) return;
    this.elapsed += this.lastFrame >= 0 ? Math.min(0.15, t - this.lastFrame) : 0;
    this.lastFrame = t;
    const speed = Number.isFinite(f.speed) ? Math.abs(f.speed) : 0;
    const v = clamp(speed / 34),
      throttle = clamp(f.throttle),
      brake = clamp(f.brake),
      drift = clamp(f.drift),
      boost = clamp(f.boost);
    const active = f.paused ? 0 : 1,
      outdoors = f.paused ? 0.28 : 1;
    // Downshift at a lower speed to keep the engine from hunting between gears.
    const dirt = clamp(f.offRoad);
    const wet = Number(f.rain);
    while (this.gear < SHIFT_SPEEDS.length - 1 && speed > SHIFT_SPEEDS[this.gear]) this.gear++;
    while (this.gear > 0 && speed < SHIFT_SPEEDS[this.gear - 1] * 0.74) this.gear--;
    const load = Math.min(1, speed / SHIFT_SPEEDS[this.gear]);
    const revs = 30 + 73 * load + 11 * throttle + 6 * boost;
    smooth(this.motor.frequency, revs + Math.sin(this.elapsed * 11) * (1.1 - v * 0.5), t, 0.065);
    smooth(this.motorFilter.frequency, 170 + load * 330 + throttle * 160, t);
    smooth(this.motorGain.gain, (0.078 + throttle * 0.067 + v * 0.018) * active, t);
    smooth(this.exhaust.gain.gain, (0.08 + throttle * 0.23) * active, t);
    const tyreGain = (0.31 * drift + brake * 0.16) * Math.min(1, speed / 7) * active;
    smooth(this.tyres.gain.gain, tyreGain * (1 - dirt * 0.78) * (1 - wet * 0.44), t);
    const rumble = 0.8 + 0.2 * Math.sin(this.elapsed * 31);
    smooth(this.rolling.gain.gain, (0.039 + 0.26 * dirt * rumble + 0.115 * wet) * Math.sqrt(v) * active, t);
    smooth(this.rolling.filter.frequency, 540 + v * 460 + 830 * wet - 320 * dirt, t);
    smooth(this.rain.gain.gain, 0.047 * wet * outdoors, t, 0.28);
    smooth(this.tyres.filter.frequency, 920 + 690 * v + 100 * Math.sin(this.elapsed * 4), t);
    smooth(this.rush.gain.gain, boost * active * 0.24, t);
    smooth(this.rush.filter.frequency, 740 + 1450 * v, t);
    const breeze = 0.5 + 0.5 * Math.sin(this.elapsed * 0.41 + Math.sin(this.elapsed * 0.16));
    const swell = (0.5 + 0.5 * Math.sin(this.elapsed * 0.74 + Math.sin(this.elapsed * 0.12))) ** 1.7;
    smooth(this.wind.gain.gain, (0.07 + breeze * 0.07 + v * 0.085) * outdoors, t, 0.2);
    smooth(this.wind.filter.frequency, 420 + 600 * breeze + 400 * v, t, 0.2);
    smooth(this.surf.gain.gain, (0.04 + 0.29 * swell) * clamp(f.shore) * outdoors, t, 0.17);
    smooth(this.surf.filter.frequency, 320 + 1300 * swell, t, 0.2);
    smooth(this.falls.gain.gain, 0.071 * clamp(f.waterfall) * outdoors, t, 0.25);
    this.score(t);
  }

  private score(now: number) {
    if (this.nextBeat < now - 0.25) this.nextBeat = now + 0.05;
    if (now + 0.2 < this.nextBeat) return;
    const bar = Math.floor(this.step / 4) % SCORE.length,
      beat = this.step % 4;
    const note = SCORE[bar][beat];
    if (this.musicLevel > 0.001) {
      if (!beat) this.tone(this.music, 'sine', hz(BASS[bar]), this.nextBeat, BEAT * 3.7, 0.09, 0.34);
      if (note) {
        this.tone(this.music, 'sine', hz(note), this.nextBeat, BEAT * 1.65, 0.073, 0.024);
        this.tone(this.music, 'sine', hz(note + 12), this.nextBeat + 0.01, BEAT * 0.82, 0.021, 0.013);
      }
    }
    this.step = (this.step + 1) % (SCORE.length * 4);
    this.nextBeat += BEAT;
  }

  private release(src: Source, ...nodes: AudioNode[]) {
    this.voices.add(src);
    src.onended = () => {
      this.voices.delete(src);
      src.disconnect();
      for (const n of nodes) n.disconnect();
    };
  }

  private tone(
    bus: GainNode,
    type: OscillatorType,
    frequency: number,
    when: number,
    duration: number,
    volume: number,
    attack = 0.012,
  ) {
    if (this.voices.size >= 35) return;
    const osc = this.ctx.createOscillator(),
      gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain).connect(bus);
    this.release(osc, gain);
    osc.start(when);
    osc.stop(when + duration + 0.015);
  }

  horn() {
    const t = this.ctx.currentTime;
    if (t - this.lastHorn < 0.24) return;
    this.lastHorn = t;
    this.tone(this.effects, 'triangle', 315, t, 0.31, 0.19, 0.027);
    this.tone(this.effects, 'triangle', 399, t, 0.3, 0.115, 0.032);
  }

  collision(strength: number) {
    const t = this.ctx.currentTime,
      intensity = clamp(strength);
    if (intensity < 0.055 || t - this.lastHit < 0.22 || this.voices.size > 31) return;
    this.lastHit = t;
    const src = this.ctx.createBufferSource();
    src.buffer = this.table;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1550 + 1050 * intensity, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + 0.15);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.15 + 0.49 * intensity, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    src.connect(filter).connect(g).connect(this.effects);
    this.release(src, filter, g);
    src.start(t, 0.4);
    src.stop(t + 0.21);
    this.tone(this.effects, 'sine', 64 + intensity * 8, t, 0.16, 0.16 * intensity);
  }

  cue(kind: Cue) {
    const t = this.ctx.currentTime;
    const notes = { select: [74], discover: [69, 74, 77], count: [62], finish: [62, 69, 74, 77] }[kind];
    notes.forEach((n, i) =>
      this.tone(this.effects, 'sine', hz(n), t + i * 0.095, kind === 'select' ? 0.1 : 0.25, 0.13),
    );
  }
  dispose() {
    for (const source of [...this.sources, ...this.voices]) {
      try {
        source.stop();
      } catch {
        /* It may already have ended. */
      }
      source.disconnect();
    }
    this.voices.clear();
    for (const node of this.nodes) node.disconnect();
  }
}
