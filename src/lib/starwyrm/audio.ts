import type { GameSettings } from "@/types/starwyrm";

const COSMIC_SCALE_HZ = [
  146.83, // D3
  174.61, // F3
  196.0, // G3
  220.0, // A3
  261.63, // C4
  293.66, // D4
  349.23, // F4
  392.0, // G4
  440.0, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
];

const ARP_PATTERN = [0, 2, 4, 5, 7, 5, 4, 2, 1, 3, 5, 8, 9, 8, 5, 3];
const BASS_PATTERN = [73.42, 73.42, 87.31, 98.0, 73.42, 73.42, 110.0, 98.0];

export class StarwyrmAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;
  private isPlayingRun = false;
  private intensity = 1;
  private hasCrown = false;
  private boostActive = false;

  private lastEatAt = 0;
  private eatStreak = 0;
  private lastNearMissAt = 0;
  private lastBoostAt = 0;

  private settings: Pick<
    GameSettings,
    "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
  > = {
    masterVolume: 0.75,
    musicVolume: 0.5,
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
      this.musicFilter.frequency.value = 1100;
      this.musicFilter.Q.value = 1.4;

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
      GameSettings,
      "masterVolume" | "musicVolume" | "sfxVolume" | "muted"
    >,
  ): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setPlayState(opts: {
    playing: boolean;
    intensity: number;
    hasCrown: boolean;
    boosting: boolean;
  }): void {
    this.isPlayingRun = opts.playing;
    this.intensity = opts.intensity;
    this.hasCrown = opts.hasCrown;
    this.boostActive = opts.boosting;

    if (this.ctx && this.musicFilter) {
      const targetCutoff = this.isPlayingRun
        ? 950 +
          this.intensity * 260 +
          (this.hasCrown ? 400 : 0) +
          (this.boostActive ? 500 : 0)
        : 650;
      this.musicFilter.frequency.setTargetAtTime(
        Math.min(4200, targetCutoff),
        this.ctx.currentTime,
        0.18,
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

      // Warm sub/mid bass on even steps
      if (step % 2 === 0) {
        const bassIdx = Math.floor(step / 2) % BASS_PATTERN.length;
        const bassFreq = BASS_PATTERN[bassIdx] * (this.hasCrown ? 1.122 : 1);
        this.playMusicTone(
          bassFreq,
          "triangle",
          0.22,
          this.isPlayingRun ? 0.26 : 0.14,
          now,
        );
      }

      // Cosmic arpeggio notes
      const noteIdx = ARP_PATTERN[step % ARP_PATTERN.length];
      const freq = COSMIC_SCALE_HZ[noteIdx % COSMIC_SCALE_HZ.length];
      const arpAmp = this.isPlayingRun
        ? 0.12 + Math.min(0.08, this.intensity * 0.014)
        : 0.06;
      const wave: OscillatorType =
        this.isPlayingRun && this.intensity >= 3 ? "sawtooth" : "sine";
      this.playMusicTone(freq, wave, 0.14, arpAmp, now);

      // Crown / high-intensity shimmer accent
      if (
        this.isPlayingRun &&
        (this.hasCrown || this.intensity >= 4) &&
        step % 4 === 2
      ) {
        this.playMusicTone(freq * 2, "sine", 0.11, 0.07, now);
      }
    }, 155);
  }

  private playMusicTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    gainPeak: number,
    startTime: number,
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private playSfxTone(opts: {
    freqStart: number;
    freqEnd?: number;
    type?: OscillatorType;
    dur: number;
    gain: number;
    delay?: number;
  }): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(opts.freqStart, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.freqEnd),
        now + opts.dur,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.gain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  private playNoiseBurst(
    dur: number,
    filterFreq: number,
    gainPeak: number,
  ): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== "running") return;
    const sampleCount = Math.max(256, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playUiClick(): void {
    this.unlock();
    this.playSfxTone({
      freqStart: 540,
      freqEnd: 780,
      type: "triangle",
      dur: 0.07,
      gain: 0.18,
    });
  }

  public playEat(isHyper = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastEatAt < 42) return;
    if (nowMs - this.lastEatAt < 420) {
      this.eatStreak = Math.min(11, this.eatStreak + 1);
    } else {
      this.eatStreak = 0;
    }
    this.lastEatAt = nowMs;

    const base = COSMIC_SCALE_HZ[(4 + this.eatStreak) % COSMIC_SCALE_HZ.length];
    this.playSfxTone({
      freqStart: base,
      freqEnd: base * (isHyper ? 1.5 : 1.25),
      type: isHyper ? "triangle" : "sine",
      dur: isHyper ? 0.15 : 0.09,
      gain: isHyper ? 0.22 : 0.14,
    });
  }

  public playComet(): void {
    this.playSfxTone({
      freqStart: 523,
      freqEnd: 1046,
      type: "triangle",
      dur: 0.22,
      gain: 0.25,
    });
    this.playSfxTone({
      freqStart: 784,
      freqEnd: 1318,
      type: "sine",
      dur: 0.24,
      gain: 0.18,
      delay: 0.05,
    });
  }

  public playCrunch(): void {
    this.playNoiseBurst(0.14, 480, 0.24);
    this.playSfxTone({
      freqStart: 240,
      freqEnd: 110,
      type: "sawtooth",
      dur: 0.16,
      gain: 0.22,
    });
  }

  public playMoonChip(): void {
    this.playNoiseBurst(0.11, 900, 0.18);
    this.playSfxTone({
      freqStart: 660,
      freqEnd: 990,
      type: "triangle",
      dur: 0.16,
      gain: 0.22,
    });
  }

  public playBoostStart(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBoostAt < 250) return;
    this.lastBoostAt = nowMs;
    this.playNoiseBurst(0.18, 640, 0.16);
    this.playSfxTone({
      freqStart: 190,
      freqEnd: 460,
      type: "sawtooth",
      dur: 0.18,
      gain: 0.14,
    });
  }

  public playSever(): void {
    this.playNoiseBurst(0.22, 1150, 0.28);
    this.playSfxTone({
      freqStart: 330,
      freqEnd: 880,
      type: "sawtooth",
      dur: 0.2,
      gain: 0.26,
    });
    this.playSfxTone({
      freqStart: 523,
      freqEnd: 1046,
      type: "triangle",
      dur: 0.25,
      gain: 0.24,
      delay: 0.07,
    });
  }

  public playNearMiss(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastNearMissAt < 180) return;
    this.lastNearMissAt = nowMs;
    this.playSfxTone({
      freqStart: 880,
      freqEnd: 1320,
      type: "sine",
      dur: 0.12,
      gain: 0.2,
    });
    this.playSfxTone({
      freqStart: 1175,
      freqEnd: 1568,
      type: "triangle",
      dur: 0.14,
      gain: 0.16,
      delay: 0.04,
    });
  }

  public playCrownSteal(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playSfxTone({
        freqStart: n,
        freqEnd: n * 1.03,
        type: "triangle",
        dur: 0.26,
        gain: 0.24,
        delay: idx * 0.065,
      });
    });
  }

  public playCrownEvent(): void {
    this.playSfxTone({
      freqStart: 440,
      freqEnd: 660,
      type: "triangle",
      dur: 0.22,
      gain: 0.2,
    });
    this.playSfxTone({
      freqStart: 660,
      freqEnd: 880,
      type: "triangle",
      dur: 0.28,
      gain: 0.2,
      delay: 0.09,
    });
  }

  public playMilestone(): void {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playSfxTone({
        freqStart: n,
        type: "sine",
        dur: 0.24,
        gain: 0.2,
        delay: idx * 0.055,
      });
    });
  }

  public playFlareWarn(): void {
    this.playSfxTone({
      freqStart: 720,
      freqEnd: 540,
      type: "sine",
      dur: 0.18,
      gain: 0.14,
    });
  }

  public playFlareBlast(): void {
    this.playNoiseBurst(0.32, 850, 0.25);
    this.playSfxTone({
      freqStart: 220,
      freqEnd: 90,
      type: "sawtooth",
      dur: 0.28,
      gain: 0.2,
    });
  }

  public playMineWarn(): void {
    this.playSfxTone({
      freqStart: 920,
      freqEnd: 1180,
      type: "square",
      dur: 0.08,
      gain: 0.12,
    });
  }

  public playMineBlast(): void {
    this.playNoiseBurst(0.28, 320, 0.3);
    this.playSfxTone({
      freqStart: 150,
      freqEnd: 48,
      type: "sawtooth",
      dur: 0.28,
      gain: 0.26,
    });
  }

  public playDeath(): void {
    this.playNoiseBurst(0.45, 260, 0.35);
    this.playSfxTone({
      freqStart: 280,
      freqEnd: 55,
      type: "sawtooth",
      dur: 0.48,
      gain: 0.3,
    });
    this.playSfxTone({
      freqStart: 180,
      freqEnd: 42,
      type: "triangle",
      dur: 0.55,
      gain: 0.26,
      delay: 0.08,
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
