import type { BgmMood, ShoutType, SpeakerId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEnabled = true;
  private currentMood: BgmMood = 'silent';
  private bgmTimer: number | null = null;
  private stepIdx = 0;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopBgmLoopOnly();
    } else if (this.bgmEnabled && this.currentMood !== 'silent') {
      this.startBgmLoop();
    }
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgmLoopOnly();
    } else if (!this.muted && this.currentMood !== 'silent') {
      this.startBgmLoop();
    }
  }

  public unlock(): void {
    this.ensureCtx();
  }

  public playTypewriterBlip(speaker: SpeakerId): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const freqMap: Record<SpeakerId, number> = {
      green: 540,
      blue: 410,
      judge: 310,
      narrator: 470,
      audience: 620,
    };

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = speaker === 'judge' ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(freqMap[speaker] ?? 460, now);

    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playUiClick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playShoutHit(shout: ShoutType): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chordMap: Record<ShoutType, number[]> = {
      objection: [293.66, 440, 587.33],
      holdit: [329.63, 493.88, 659.25],
      takethat: [349.23, 523.25, 698.46],
      sustained: [261.63, 392.0, 523.25],
      overruled: [220.0, 311.13, 440.0],
      order: [246.94, 369.99, 493.88],
    };

    const freqs = chordMap[shout] ?? [300, 450, 600];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.04);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  public playGavel(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [0, 0.15].forEach((offset) => {
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(72, t + 0.09);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playDeskSlam(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playScaleShift(positive: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = positive ? [523.25, 659.25, 783.99] : [493.88, 440.0, 349.23];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playHpDamage(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [195, 185].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      osc.frequency.linearRampToValueAtTime(95, now + 0.28);
      gain.gain.setValueAtTime(0.11, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.32);
    });
  }

  public startBgm(mood: BgmMood): void {
    if (this.currentMood === mood && this.bgmTimer !== null) return;
    this.currentMood = mood;
    this.stopBgmLoopOnly();
    if (!this.muted && this.bgmEnabled && mood !== 'silent') {
      this.startBgmLoop();
    }
  }

  public stopBgm(): void {
    this.currentMood = 'silent';
    this.stopBgmLoopOnly();
  }

  private stopBgmLoopOnly(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop(): void {
    if (typeof window === 'undefined') return;
    const patterns: Record<Exclude<BgmMood, 'silent'>, { intervalMs: number; notes: number[]; wave: OscillatorType }> = {
      briefing: {
        intervalMs: 420,
        notes: [220, 261.63, 329.63, 293.66, 246.94, 293.66, 392, 329.63],
        wave: 'triangle',
      },
      trial: {
        intervalMs: 360,
        notes: [196, 246.94, 293.66, 246.94, 220, 261.63, 329.63, 261.63],
        wave: 'triangle',
      },
      cross_exam: {
        intervalMs: 280,
        notes: [174.61, 220, 261.63, 220, 164.81, 207.65, 246.94, 207.65],
        wave: 'sine',
      },
      pursuit: {
        intervalMs: 210,
        notes: [220, 329.63, 293.66, 392, 246.94, 349.23, 329.63, 440],
        wave: 'triangle',
      },
      verdict: {
        intervalMs: 460,
        notes: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 392],
        wave: 'sine',
      },
    };

    const mood = this.currentMood;
    if (mood === 'silent') return;
    const cfg = patterns[mood];
    this.stepIdx = 0;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || this.currentMood === 'silent') return;
      const ctx = this.ensureCtx();
      if (!ctx) return;

      const freq = cfg.notes[this.stepIdx % cfg.notes.length];
      this.stepIdx += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + cfg.intervalMs / 1100);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + cfg.intervalMs / 1000);
    }, cfg.intervalMs);
  }
}

export const soundEngine = new SoundEngine();
