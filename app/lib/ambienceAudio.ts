'use client';

export type AmbienceMode = 'off' | 'rain' | 'cathedral' | 'fireplace';

export const AMBIENCE_OPTIONS: Array<{ id: AmbienceMode; label: string }> = [
  { id: 'off', label: 'Silence (Off)' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'cathedral', label: 'Cathedral Hush' },
  { id: 'fireplace', label: 'Warm Fireplace' },
];

const MAX_GAIN = 0.22;

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * seconds;
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
  }
  return buffer;
}

function createFireplaceBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * seconds;
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      const crackle = Math.random() > 0.9994 ? (Math.random() * 2 - 1) * 0.35 : 0;
      out[i] = last * 2.2 + crackle;
    }
  }
  return buffer;
}

export class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private currentMode: AmbienceMode = 'off';
  private volume = 0.45; // 0..1 UI slider scaled to 0..MAX_GAIN

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private clearSources() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  private targetGain(): number {
    return Math.min(MAX_GAIN, Math.max(0, this.volume * MAX_GAIN));
  }

  async setMode(mode: AmbienceMode, sliderValue?: number): Promise<void> {
    if (typeof sliderValue === 'number') {
      this.volume = Math.min(1, Math.max(0, sliderValue));
    }

    if (mode === 'off') {
      this.currentMode = 'off';
      this.fadeOutAndStop(0.6);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore autoplay restrictions
      }
    }

    this.clearSources();
    this.currentMode = mode;

    const now = ctx.currentTime;
    if (mode === 'rain') {
      const noise = ctx.createBufferSource();
      noise.buffer = createPinkNoiseBuffer(ctx, 4);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.5;

      const gentleLow = ctx.createBiquadFilter();
      gentleLow.type = 'lowpass';
      gentleLow.frequency.value = 2200;

      noise.connect(filter);
      filter.connect(gentleLow);
      gentleLow.connect(this.masterGain);
      noise.start(now);
      this.activeSources.push(noise);
      this.activeNodes.push(filter, gentleLow);
    } else if (mode === 'cathedral') {
      const air = ctx.createBufferSource();
      air.buffer = createPinkNoiseBuffer(ctx, 5);
      air.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.value = 340;

      const airGain = ctx.createGain();
      airGain.gain.value = 0.65;

      const drone1 = ctx.createOscillator();
      drone1.type = 'sine';
      drone1.frequency.value = 110; // gentle A2 hum
      const drone2 = ctx.createOscillator();
      drone2.type = 'sine';
      drone2.frequency.value = 164.81; // soft fifth E3

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.08;

      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(this.masterGain);
      drone1.connect(droneGain);
      drone2.connect(droneGain);
      droneGain.connect(this.masterGain);

      air.start(now);
      drone1.start(now);
      drone2.start(now);
      this.activeSources.push(air, drone1, drone2);
      this.activeNodes.push(airFilter, airGain, droneGain);
    } else if (mode === 'fireplace') {
      const fire = ctx.createBufferSource();
      fire.buffer = createFireplaceBuffer(ctx, 4);
      fire.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 780;

      fire.connect(lowpass);
      lowpass.connect(this.masterGain);
      fire.start(now);
      this.activeSources.push(fire);
      this.activeNodes.push(lowpass);
    }

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.targetGain(), now + 0.8);
  }

  setVolume(sliderValue: number): void {
    this.volume = Math.min(1, Math.max(0, sliderValue));
    if (!this.ctx || !this.masterGain || this.currentMode === 'off') return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.targetGain(), now + 0.15);
  }

  fadeOutAndStop(seconds = 1.2): void {
    if (!this.ctx || !this.masterGain) {
      this.clearSources();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0, now + seconds);
    window.setTimeout(() => {
      if (this.currentMode === 'off') {
        this.clearSources();
      }
    }, Math.round(seconds * 1000) + 120);
  }

  dispose(): void {
    this.currentMode = 'off';
    this.clearSources();
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // ignore close errors
      }
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
