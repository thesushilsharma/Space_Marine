import type { GardenId, PetalSettings, PowerupKind } from "@/types/petal-storm";

// Dreamy Lydian/Pentatonic cosmic garden scales per garden
const GARDEN_SCALES: Record<GardenId, number[]> = {
  1: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99], // C Major Pentatonic
  2: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // A Minor Pentatonic
  3: [246.94, 293.66, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0], // B Dorian/Mystic
};

const GARDEN_BASS: Record<GardenId, number[]> = {
  1: [130.81, 130.81, 146.83, 164.81, 130.81, 130.81, 196.0, 164.81],
  2: [110.0, 110.0, 130.81, 146.83, 110.0, 110.0, 164.81, 146.83],
  3: [123.47, 123.47, 146.83, 185.0, 123.47, 123.47, 220.0, 185.0],
};

const ARP_SEQ = [0, 2, 4, 5, 7, 6, 4, 2, 1, 3, 5, 7, 8, 7, 5, 3];

export class PetalstormAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;
  private gardenId: GardenId = 1;
  private playing = false;
  private slowTime = false;
  private guardianActive = false;

  private lastShootAt = 0;
  private lastPearlAt = 0;
  private lastGrazeAt = 0;
  private pearlPitchIdx = 0;

  private settings: Pick<
    PetalSettings,
    "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
  > = {
    masterVolume: 0.75,
    musicVolume: 0.48,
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
      this.musicFilter.frequency.value = 1150;
      this.musicFilter.Q.value = 1.5;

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
      PetalSettings,
      "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
    >,
  ): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setState(opts: {
    playing: boolean;
    gardenId: GardenId;
    slowTime: boolean;
    guardianActive: boolean;
  }): void {
    this.playing = opts.playing;
    this.gardenId = opts.gardenId;
    this.slowTime = opts.slowTime;
    this.guardianActive = opts.guardianActive;

    if (this.ctx && this.musicFilter) {
      const cutoff = this.slowTime
        ? 440
        : this.playing
          ? this.guardianActive
            ? 2400
            : 1350
          : 720;
      this.musicFilter.frequency.setTargetAtTime(
        cutoff,
        this.ctx.currentTime,
        0.12,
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
      this.settings.musicVolume * 0.4,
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

      // Dreamy half-time pulse during Slow-Time
      if (this.slowTime && step % 2 === 1) return;

      const scale = GARDEN_SCALES[this.gardenId];
      const bass = GARDEN_BASS[this.gardenId];

      if (step % 2 === 0) {
        const bf = bass[Math.floor(step / 2) % bass.length];
        this.musicTone(bf, "triangle", 0.24, this.playing ? 0.22 : 0.12, now);
      }

      const f = scale[ARP_SEQ[step % ARP_SEQ.length] % scale.length];
      const wave: OscillatorType = this.guardianActive ? "triangle" : "sine";
      const amp = this.playing ? (this.guardianActive ? 0.14 : 0.1) : 0.06;
      this.musicTone(f, wave, 0.18, amp, now);

      if (this.guardianActive && step % 4 === 2) {
        this.musicTone(f * 1.5, "sine", 0.12, 0.06, now);
      }
    }, 150);
  }

  private musicTone(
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
    g.gain.linearRampToValueAtTime(peak, start + 0.015);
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
    this.tone({ f1: 620, f2: 920, type: "sine", dur: 0.065, gain: 0.16 });
  }

  public playShoot(isLance: boolean): void {
    const now = performance.now();
    if (now - this.lastShootAt < 50) return;
    this.lastShootAt = now;
    this.tone({
      f1: isLance ? 1120 : 940,
      f2: isLance ? 440 : 380,
      type: isLance ? "triangle" : "sine",
      dur: 0.075,
      gain: isLance ? 0.14 : 0.09,
    });
  }

  public playPearl(): void {
    const now = performance.now();
    if (now - this.lastPearlAt < 38) return;
    if (now - this.lastPearlAt < 360) {
      this.pearlPitchIdx = Math.min(8, this.pearlPitchIdx + 1);
    } else {
      this.pearlPitchIdx = 0;
    }
    this.lastPearlAt = now;
    const scale = GARDEN_SCALES[this.gardenId];
    const f = scale[this.pearlPitchIdx % scale.length];
    this.tone({ f1: f * 1.5, f2: f * 2, type: "sine", dur: 0.11, gain: 0.15 });
  }

  public playGraze(): void {
    const now = performance.now();
    if (now - this.lastGrazeAt < 90) return;
    this.lastGrazeAt = now;
    this.tone({ f1: 1280, f2: 1760, type: "sine", dur: 0.06, gain: 0.11 });
  }

  public playSlowEnter(): void {
    this.tone({ f1: 680, f2: 260, type: "sine", dur: 0.22, gain: 0.2 });
  }

  public playPowerup(kind: PowerupKind): void {
    const base =
      kind === "lance"
        ? 523
        : kind === "drones"
          ? 587
          : kind === "shield"
            ? 659
            : 784;
    this.tone({
      f1: base,
      f2: base * 1.25,
      type: "triangle",
      dur: 0.16,
      gain: 0.22,
    });
    this.tone({
      f1: base * 1.5,
      f2: base * 2,
      type: "sine",
      dur: 0.2,
      gain: 0.18,
      delay: 0.05,
    });
  }

  public playBurst(): void {
    this.noise(0.36, 950, 0.28);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone({
        f1: f,
        f2: f * 1.15,
        type: "sine",
        dur: 0.28,
        gain: 0.2,
        delay: idx * 0.03,
      });
    });
  }

  public playEnemyPop(): void {
    this.noise(0.14, 720, 0.18);
    this.tone({ f1: 360, f2: 140, type: "triangle", dur: 0.14, gain: 0.18 });
  }

  public playHazardWarn(): void {
    this.tone({ f1: 820, f2: 640, type: "sine", dur: 0.16, gain: 0.12 });
  }

  public playHazardFire(): void {
    this.noise(0.22, 1100, 0.2);
    this.tone({ f1: 420, f2: 180, type: "sawtooth", dur: 0.2, gain: 0.16 });
  }

  public playGuardianArrive(): void {
    [220, 277.18, 329.63, 440].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "triangle",
        dur: 0.34,
        gain: 0.2,
        delay: idx * 0.09,
      });
    });
  }

  public playGuardianPhase(): void {
    this.noise(0.3, 880, 0.24);
    this.tone({ f1: 330, f2: 880, type: "triangle", dur: 0.3, gain: 0.24 });
  }

  public playGuardianDefeat(): void {
    this.noise(0.6, 560, 0.34);
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "sine",
        dur: 0.35,
        gain: 0.24,
        delay: idx * 0.08,
      });
    });
  }

  public playShieldAbsorb(): void {
    this.tone({ f1: 740, f2: 390, type: "sine", dur: 0.18, gain: 0.22 });
  }

  public playHit(): void {
    this.noise(0.28, 340, 0.3);
    this.tone({ f1: 220, f2: 58, type: "sawtooth", dur: 0.28, gain: 0.26 });
  }

  public playVictory(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "triangle",
        dur: 0.32,
        gain: 0.22,
        delay: idx * 0.085,
      });
    });
  }

  public playGameOver(): void {
    [349.23, 311.13, 261.63, 196.0].forEach((f, idx) => {
      this.tone({
        f1: f,
        type: "sine",
        dur: 0.28,
        gain: 0.22,
        delay: idx * 0.1,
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
