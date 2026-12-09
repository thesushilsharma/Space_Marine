import type { SpaceMarineSettings } from "@/types/space-marine";

const SCALE_HZ = [
  130.81, 155.56, 174.61, 196.0, 233.08, 261.63, 311.13, 349.23, 392.0, 466.16,
  523.25,
];
const ARP = [0, 2, 3, 5, 7, 5, 3, 2, 1, 3, 4, 6, 8, 6, 4, 3];
const BASS = [65.41, 65.41, 77.78, 87.31, 65.41, 65.41, 98.0, 87.31];

export class SpaceMarineAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;
  private playingRun = false;
  private bossActive = false;
  private timeSlow = false;
  private wave = 1;

  private lastLaserAt = 0;
  private lastGrazeAt = 0;

  private settings: Pick<
    SpaceMarineSettings,
    "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
  > = {
    masterVolume: 0.75,
    musicVolume: 0.45,
    sfxVolume: 0.8,
    muted: false,
  };

  public unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicFilter = this.ctx.createBiquadFilter();

      this.musicFilter.type = "lowpass";
      this.musicFilter.frequency.value = 1000;
      this.musicFilter.Q.value = 1.6;

      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    if (!this.musicTimer) {
      this.startMusicLoop();
    }
  }

  public updateSettings(
    next: Pick<
      SpaceMarineSettings,
      "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
    >,
  ): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setState(opts: {
    playing: boolean;
    wave: number;
    bossActive: boolean;
    timeSlow: boolean;
  }): void {
    this.playingRun = opts.playing;
    this.wave = opts.wave;
    this.bossActive = opts.bossActive;
    this.timeSlow = opts.timeSlow;
    if (this.ctx && this.musicFilter) {
      const cutoff = this.timeSlow
        ? 480
        : this.playingRun
          ? 1100 + this.wave * 180 + (this.bossActive ? 650 : 0)
          : 640;
      this.musicFilter.frequency.setTargetAtTime(
        Math.min(4400, cutoff),
        this.ctx.currentTime,
        0.14,
      );
    }
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain)
      return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicVolume * 0.42,
      now,
      0.06,
    );
    this.sfxGain.gain.setTargetAtTime(
      this.settings.sfxVolume * 0.72,
      now,
      0.04,
    );
  }

  private startMusicLoop(): void {
    if (this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || !this.musicFilter)
        return;
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;

      const now = this.ctx.currentTime;
      const step = this.stepIdx % 16;
      this.stepIdx++;

      if (this.timeSlow && step % 2 === 1) return; // Half-time groove during Time Slow!

      if (step % 2 === 0) {
        const bassIdx = Math.floor(step / 2) % BASS.length;
        const bassFreq = BASS[bassIdx] * (this.bossActive ? 1.122 : 1);
        this.playMusicTone(
          bassFreq,
          "sawtooth",
          0.19,
          this.playingRun ? 0.2 : 0.11,
          now,
        );
      }

      const noteIdx = ARP[step % ARP.length];
      const freq = SCALE_HZ[noteIdx % SCALE_HZ.length];
      const amp = this.playingRun ? 0.11 + (this.bossActive ? 0.05 : 0) : 0.055;
      this.playMusicTone(
        freq,
        this.bossActive ? "square" : "triangle",
        0.13,
        amp,
        now,
      );
    }, 145);
  }

  private playMusicTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    peak: number,
    start: number,
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private tone(opts: {
    f1: number;
    f2?: number;
    type?: OscillatorType;
    dur: number;
    gain: number;
    delay?: number;
  }): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(opts.f1, now);
    if (opts.f2 && opts.f2 !== opts.f1) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(24, opts.f2),
        now + opts.dur,
      );
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(opts.gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  private noise(dur: number, cutoff: number, peak: number): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== "running") return;
    const count = Math.max(256, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, count, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < count; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / count);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 1.1;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playUiClick(): void {
    this.unlock();
    this.tone({ f1: 540, f2: 820, type: "triangle", dur: 0.065, gain: 0.16 });
  }

  public playLaser(isTri = false): void {
    const now = performance.now();
    if (now - this.lastLaserAt < 45) return;
    this.lastLaserAt = now;
    this.tone({
      f1: isTri ? 880 : 760,
      f2: 240,
      type: "sawtooth",
      dur: 0.09,
      gain: 0.14,
    });
    if (isTri) {
      this.tone({
        f1: 1080,
        f2: 340,
        type: "triangle",
        dur: 0.08,
        gain: 0.1,
        delay: 0.015,
      });
    }
  }

  public playBoost(): void {
    this.noise(0.18, 680, 0.18);
    this.tone({ f1: 180, f2: 520, type: "sawtooth", dur: 0.18, gain: 0.16 });
  }

  public playAsteroidBreak(size: number): void {
    this.noise(0.16, size > 24 ? 320 : 540, 0.24);
    this.tone({
      f1: size > 24 ? 140 : 210,
      f2: 58,
      type: "triangle",
      dur: 0.18,
      gain: 0.22,
    });
  }

  public playEnemyBoom(isGunship: boolean): void {
    this.noise(isGunship ? 0.28 : 0.2, 460, 0.28);
    this.tone({
      f1: isGunship ? 220 : 280,
      f2: 55,
      type: "sawtooth",
      dur: 0.24,
      gain: 0.24,
    });
  }

  public playBossBoom(): void {
    this.noise(0.55, 280, 0.36);
    this.tone({ f1: 180, f2: 38, type: "sawtooth", dur: 0.55, gain: 0.32 });
    this.tone({
      f1: 523.25,
      f2: 1046.5,
      type: "triangle",
      dur: 0.35,
      gain: 0.22,
      delay: 0.15,
    });
  }

  public playSmartBomb(): void {
    this.noise(0.45, 520, 0.34);
    this.tone({ f1: 320, f2: 45, type: "sawtooth", dur: 0.45, gain: 0.3 });
    this.tone({
      f1: 880,
      f2: 160,
      type: "sine",
      dur: 0.35,
      gain: 0.2,
      delay: 0.03,
    });
  }

  public playPowerup(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this.tone({
        f1: f,
        f2: f * 1.04,
        type: "triangle",
        dur: 0.14,
        gain: 0.2,
        delay: idx * 0.045,
      });
    });
  }

  public playShieldAbsorb(): void {
    this.tone({ f1: 620, f2: 310, type: "sine", dur: 0.16, gain: 0.22 });
  }

  public playGraze(): void {
    const now = performance.now();
    if (now - this.lastGrazeAt < 200) return;
    this.lastGrazeAt = now;
    this.tone({ f1: 980, f2: 1480, type: "sine", dur: 0.09, gain: 0.14 });
  }

  public playHit(): void {
    this.noise(0.28, 300, 0.32);
    this.tone({ f1: 190, f2: 48, type: "sawtooth", dur: 0.3, gain: 0.28 });
  }

  public playWaveClear(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "triangle",
        dur: 0.22,
        gain: 0.2,
        delay: idx * 0.06,
      });
    });
  }

  public playBossAppear(): void {
    this.tone({ f1: 220, f2: 165, type: "sawtooth", dur: 0.3, gain: 0.22 });
    this.tone({
      f1: 220,
      f2: 165,
      type: "sawtooth",
      dur: 0.3,
      gain: 0.22,
      delay: 0.34,
    });
  }

  public playUpgrade(): void {
    this.tone({ f1: 440, f2: 880, type: "triangle", dur: 0.18, gain: 0.22 });
  }

  public playWin(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "triangle",
        dur: 0.28,
        gain: 0.24,
        delay: idx * 0.075,
      });
    });
  }

  public playGameOver(): void {
    [293.66, 261.63, 220.0, 146.83].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "sawtooth",
        dur: 0.26,
        gain: 0.22,
        delay: idx * 0.09,
      });
    });
  }

  public dispose(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
