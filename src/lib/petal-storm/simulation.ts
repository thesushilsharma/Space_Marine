import {
  DIFFICULTIES,
  GARDENS,
  POWERUP_INFO,
  PS_H,
  PS_W,
} from "@/lib/petal-storm/constants";
import type {
  BloomPickup,
  BulletShape,
  EnemyArchetype,
  GardenHazard,
  GardenId,
  PetalBullet,
  PetalCallout,
  PetalEnemy,
  PetalEvent,
  PetalGuardian,
  PetalHudSnapshot,
  PetalInput,
  PetalParticle,
  PetalPhase,
  PetalPlayer,
  PetalSettings,
  PetalShockwave,
  PowerupKind,
  RadiantPearl,
  StageRunStats,
} from "@/types/petal-storm";

const TAU = Math.PI * 2;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function pointSegDistSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const l2 = vx * vx + vy * vy;
  if (l2 <= 0.0001) return (px - x1) ** 2 + (py - y1) ** 2;
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / l2, 0, 1);
  return (px - (x1 + t * vx)) ** 2 + (py - (y1 + t * vy)) ** 2;
}

export class PetalstormWorld {
  public phase: PetalPhase = "title";
  public gardenId: GardenId = 1;
  public campaignMode = true;

  public player: PetalPlayer = this.createFreshPlayer();
  public bullets: PetalBullet[] = [];
  public enemies: PetalEnemy[] = [];
  public guardian: PetalGuardian | null = null;
  public hazards: GardenHazard[] = [];
  public pearls: RadiantPearl[] = [];
  public pickups: BloomPickup[] = [];
  public particles: PetalParticle[] = [];
  public shockwaves: PetalShockwave[] = [];
  public callouts: PetalCallout[] = [];
  public pendingEvents: PetalEvent[] = [];

  public score = 0;
  public bestScore = 0;
  public pearlCount = 0;
  public grazeCount = 0;
  public combo = 0;
  public comboTimer = 0;
  public peakCombo = 0;
  public multiplier = 1;
  public lives = 3;
  public maxLives = 3;

  public stageTime = 0;
  public stageDurationTarget = 30;
  public shakeAmount = 0;
  public runStats: StageRunStats | null = null;

  private settings: PetalSettings;
  private nextId = 1;
  private waveCursor = 0;
  private hazardTimer = 4.5;
  private droneFireTimer = 0;
  private prevSlowActive = false;
  private prevPowerPressed = false;
  private banner: {
    title: string;
    subtitle: string;
    tone: "pearl" | "rose" | "gold";
    timer: number;
  } | null = null;

  constructor(settings: PetalSettings, bestScore = 0) {
    this.settings = settings;
    this.bestScore = bestScore;
    this.initTitleDemo(1);
  }

  private createFreshPlayer(): PetalPlayer {
    return {
      x: PS_W * 0.5,
      y: PS_H - 92,
      vx: 0,
      vy: 0,
      hitboxRadius: 4.5,
      grazeRadius: 26,
      invincible: 2.2,
      slowTimeActive: false,
      slowMeter: 100,
      resonance: 45,
      activeLance: 0,
      activeDrones: 0,
      shieldPetals: 0,
      activeShieldTimer: 0,
      fireCooldown: 0,
      droneAngle: 0,
      tilt: 0,
    };
  }

  public updateSettings(settings: PetalSettings): void {
    this.settings = settings;
  }

  public initTitleDemo(gardenId: GardenId = 1): void {
    this.gardenId = gardenId;
    this.phase = "title";
    this.clearStageEntities();
    this.player = this.createFreshPlayer();
    this.banner = null;
    this.runStats = null;

    // Gentle decorative petals & demo wisps for title backdrop
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        id: this.nextId++,
        x: Math.random() * PS_W,
        y: Math.random() * PS_H,
        vx: (Math.random() - 0.5) * 28,
        vy: 18 + Math.random() * 24,
        size: 6 + Math.random() * 6,
        color: GARDENS[gardenId].accentColor,
        alpha: 0.55,
        life: 0,
        maxLife: 999,
        rot: Math.random() * TAU,
        rotSpeed: (Math.random() - 0.5) * 1.5,
        isPetal: true,
      });
    }
  }

  public startStage(
    gardenId: GardenId,
    settings: PetalSettings,
    opts?: {
      campaign?: boolean;
      carryScore?: number;
      carryLives?: number;
      carryPearls?: number;
    },
  ): void {
    this.settings = settings;
    this.gardenId = gardenId;
    this.campaignMode = opts?.campaign ?? true;
    this.phase = "playing";
    this.clearStageEntities();

    const diff = DIFFICULTIES[settings.difficulty];
    this.maxLives = diff.lives;
    this.lives = opts?.carryLives ?? diff.lives;
    this.score = opts?.carryScore ?? 0;
    this.pearlCount = opts?.carryPearls ?? 0;
    this.grazeCount = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.peakCombo = 0;
    this.multiplier = 1;
    this.stageTime = 0;
    this.waveCursor = 0;
    this.hazardTimer = 4.2;
    this.droneFireTimer = 0;
    this.shakeAmount = 0;
    this.runStats = null;
    this.prevSlowActive = false;
    this.prevPowerPressed = false;
    this.player = this.createFreshPlayer();

    const g = GARDENS[gardenId];
    this.setBanner(
      `GARDEN ${gardenId}: ${g.name.toUpperCase()}`,
      g.subtitle,
      "pearl",
      3.4,
    );
  }

  private clearStageEntities(): void {
    this.bullets = [];
    this.enemies = [];
    this.guardian = null;
    this.hazards = [];
    this.pearls = [];
    this.pickups = [];
    this.particles = [];
    this.shockwaves = [];
    this.callouts = [];
    this.pendingEvents = [];
  }

  public step(dt: number, input: PetalInput): void {
    if (
      this.phase === "paused" ||
      this.phase === "stageClear" ||
      this.phase === "gameover" ||
      this.phase === "victory"
    ) {
      return;
    }

    const cDt = Math.min(0.05, dt);
    this.shakeAmount = Math.max(0, this.shakeAmount - cDt * 2.5);

    if (this.phase === "title") {
      for (const p of this.particles) {
        p.x += p.vx * cDt;
        p.y += p.vy * cDt;
        p.rot += p.rotSpeed * cDt;
        if (p.y > PS_H + 20) {
          p.y = -20;
          p.x = Math.random() * PS_W;
        }
      }
      return;
    }

    const diff = DIFFICULTIES[this.settings.difficulty];
    const p = this.player;

    if (this.banner) {
      this.banner.timer -= cDt;
      if (this.banner.timer <= 0) this.banner = null;
    }

    // Slow-Time activation & meter management
    if (input.slowTime && p.slowMeter > (p.slowTimeActive ? 0.5 : 8)) {
      if (!p.slowTimeActive) {
        p.slowTimeActive = true;
        this.pendingEvents.push({ type: "slowEnter" });
      }
      p.slowMeter = Math.max(0, p.slowMeter - 26 * cDt);
      if (p.slowMeter <= 0) p.slowTimeActive = false;
    } else {
      p.slowTimeActive = false;
      p.slowMeter = Math.min(
        100,
        p.slowMeter + 9.5 * diff.slowRechargeScale * cDt,
      );
    }
    this.prevSlowActive = p.slowTimeActive;
    void this.prevSlowActive;

    const worldScale = p.slowTimeActive ? 0.38 : 1.0;
    const worldDt = cDt * worldScale;

    this.stageTime += worldDt;

    // Player movement (always snappy; focuses cleanly during Slow-Time)
    const moveSpeed = p.slowTimeActive ? 215 : 350;
    let mx = input.moveX;
    let my = input.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    p.vx = mx * moveSpeed;
    p.vy = my * moveSpeed;
    p.x = clamp(p.x + p.vx * cDt, 24, PS_W - 24);
    p.y = clamp(p.y + p.vy * cDt, 34, PS_H - 28);
    p.tilt += (mx * 0.28 - p.tilt) * (1 - Math.exp(-14 * cDt));

    p.invincible = Math.max(0, p.invincible - cDt);
    p.activeLance = Math.max(0, p.activeLance - cDt);
    p.activeDrones = Math.max(0, p.activeDrones - cDt);
    p.activeShieldTimer = Math.max(0, p.activeShieldTimer - cDt);
    if (p.activeShieldTimer <= 0 && p.shieldPetals > 0) {
      p.shieldPetals = 0;
    }
    p.droneAngle += cDt * 2.8;

    // Power-up activation via Resonance
    if (input.activatePower && !this.prevPowerPressed) {
      this.tryActivateResonancePower();
    }
    this.prevPowerPressed = input.activatePower;

    // Primary fire & Lance
    p.fireCooldown = Math.max(0, p.fireCooldown - cDt);
    if ((input.fire || this.settings.autoFire) && p.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // Orbiting Bloom Drones auto-fire
    if (p.activeDrones > 0) {
      this.droneFireTimer -= cDt;
      if (this.droneFireTimer <= 0) {
        this.droneFireTimer = 0.24;
        this.fireBloomDrones();
      }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= cDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }

    // Ambient floating garden petals
    if (Math.random() < 4.5 * worldDt) {
      this.particles.push({
        id: this.nextId++,
        x: Math.random() * PS_W,
        y: -14,
        vx: (Math.random() - 0.5) * 32,
        vy: 38 + Math.random() * 40,
        size: 5 + Math.random() * 4,
        color: GARDENS[this.gardenId].accentColor,
        alpha: 0.45,
        life: 0,
        maxLife: 12,
        rot: Math.random() * TAU,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        isPetal: true,
      });
    }

    // Choreographed stage progression -> Guardian
    if (!this.guardian) {
      this.stepStageChoreography(worldDt);
    }

    this.stepHazards(worldDt);
    this.stepEnemies(worldDt);
    this.stepGuardian(worldDt);
    this.stepBullets(cDt, worldDt);
    this.stepPearlsAndPickups(cDt, worldDt);
    this.stepVisualFx(cDt);
  }

  private tryActivateResonancePower(): void {
    const p = this.player;
    if (p.resonance >= 100) {
      p.resonance = 0;
      this.unleashStormBurst();
      return;
    }
    if (p.resonance >= 55) {
      p.resonance -= 55;
      p.activeLance = Math.max(p.activeLance, 8);
      p.activeDrones = Math.max(p.activeDrones, 8);
      this.pendingEvents.push({ type: "powerup", kind: "lance" });
      this.addCallout(p.x, p.y - 28, "OVERDRIVE BLOOM!", 0x67e8f9, 1.15);
      this.shockwaves.push({
        id: this.nextId++,
        x: p.x,
        y: p.y,
        startRadius: 12,
        endRadius: 85,
        color: 0x67e8f9,
        life: 0,
        maxLife: 0.35,
      });
    }
  }

  private firePlayerWeapon(): void {
    const p = this.player;
    const hasLance = p.activeLance > 0;
    p.fireCooldown = hasLance ? 0.085 : 0.11;
    this.pendingEvents.push({ type: "shoot", isLance: hasLance });

    if (hasLance) {
      for (const ox of [-14, 14]) {
        this.bullets.push({
          id: this.nextId++,
          x: p.x + ox,
          y: p.y - 20,
          vx: ox * 1.4,
          vy: -760,
          ax: 0,
          ay: 0,
          r: 7,
          fromEnemy: false,
          shape: "lance",
          color: 0x67e8f9,
          rot: 0,
          life: 1.4,
          maxLife: 1.4,
          damage: 0.78,
          piercing: true,
          grazed: false,
        });
      }
      this.bullets.push({
        id: this.nextId++,
        x: p.x,
        y: p.y - 24,
        vx: 0,
        vy: -780,
        ax: 0,
        ay: 0,
        r: 6,
        fromEnemy: false,
        shape: "lance",
        color: 0xffffff,
        rot: 0,
        life: 1.4,
        maxLife: 1.4,
        damage: 0.72,
        piercing: true,
        grazed: false,
      });
    } else {
      for (const ox of [-9, 9]) {
        this.bullets.push({
          id: this.nextId++,
          x: p.x + ox,
          y: p.y - 16,
          vx: ox * 2.2,
          vy: -650,
          ax: 0,
          ay: 0,
          r: 5,
          fromEnemy: false,
          shape: "orb",
          color: 0xa5f3fc,
          rot: 0,
          life: 1.4,
          maxLife: 1.4,
          damage: 1.0,
          piercing: false,
          grazed: false,
        });
      }
    }
  }

  private fireBloomDrones(): void {
    const p = this.player;
    for (let i = 0; i < 3; i++) {
      const a = p.droneAngle + (i * TAU) / 3;
      const dx = p.x + Math.cos(a) * 38;
      const dy = p.y + Math.sin(a) * 38;

      // Aim toward nearest enemy or guardian weak point
      let tx = dx;
      let ty = dy - 300;
      let bestD = Number.POSITIVE_INFINITY;
      for (const e of this.enemies) {
        const d = (e.x - dx) ** 2 + (e.y - dy) ** 2;
        if (d < bestD) {
          bestD = d;
          tx = e.x;
          ty = e.y;
        }
      }
      if (this.guardian) {
        const g = this.guardian;
        const activeWp = g.weakPoints.find((w) => !w.broken);
        const gx = activeWp ? g.x + activeWp.offsetX : g.x;
        const gy = activeWp ? g.y + activeWp.offsetY : g.y;
        const d = (gx - dx) ** 2 + (gy - dy) ** 2;
        if (d < bestD) {
          tx = gx;
          ty = gy;
        }
      }

      const ang = Math.atan2(ty - dy, tx - dx);
      this.bullets.push({
        id: this.nextId++,
        x: dx,
        y: dy,
        vx: Math.cos(ang) * 560,
        vy: Math.sin(ang) * 560,
        ax: 0,
        ay: 0,
        r: 4.5,
        fromEnemy: false,
        shape: "orb",
        color: 0xfde047,
        rot: ang + Math.PI / 2,
        life: 1.6,
        maxLife: 1.6,
        damage: 0.85,
        piercing: false,
        grazed: false,
      });
    }
  }

  private unleashStormBurst(): void {
    const p = this.player;
    this.pendingEvents.push({ type: "burst" });
    this.addShake(0.7);
    this.shockwaves.push({
      id: this.nextId++,
      x: p.x,
      y: p.y,
      startRadius: 16,
      endRadius: 560,
      color: 0xf472b6,
      life: 0,
      maxLife: 0.55,
    });
    this.addCallout(p.x, p.y - 32, "STORM BURST!", 0xf472b6, 1.35);
    p.invincible = Math.max(p.invincible, 1.2);

    // Convert EVERY enemy bullet on screen into Radiant Pearls!
    let converted = 0;
    const nextBullets: PetalBullet[] = [];
    for (const b of this.bullets) {
      if (b.fromEnemy) {
        converted++;
        this.spawnPearl(b.x, b.y, false);
        this.burstParticles(b.x, b.y, 0xf472b6, 2, true);
      } else {
        nextBullets.push(b);
      }
    }
    this.bullets = nextBullets;

    if (converted > 0) {
      const bonus = converted * 25;
      this.addScore(bonus);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hp -= 12;
      e.hitFlash = 0.2;
      if (e.hp <= 0) {
        this.destroyEnemy(e);
        this.enemies.splice(i, 1);
      }
    }
    if (this.guardian && this.guardian.invulnTimer <= 0) {
      this.damageGuardian(26);
    }
  }

  private stepStageChoreography(dt: number): void {
    // Spawn themed enemy squads across 30s leading up to Guardian
    const waveSchedule = [
      {
        t: 1.0,
        kind:
          this.gardenId === 1
            ? "wisp"
            : this.gardenId === 2
              ? "striker"
              : "butterfly",
        count: 3,
      },
      {
        t: 5.5,
        kind:
          this.gardenId === 1
            ? "jelly"
            : this.gardenId === 2
              ? "censer"
              : "choir",
        count: 2,
      },
      { t: 10.5, kind: "moth", count: 3 },
      {
        t: 15.5,
        kind:
          this.gardenId === 1
            ? "jelly"
            : this.gardenId === 2
              ? "striker"
              : "butterfly",
        count: 3,
      },
      {
        t: 21.0,
        kind:
          this.gardenId === 1
            ? "wisp"
            : this.gardenId === 2
              ? "censer"
              : "choir",
        count: 3,
      },
      { t: 25.5, kind: this.gardenId === 3 ? "choir" : "moth", count: 3 },
    ] as const;

    while (
      this.waveCursor < waveSchedule.length &&
      this.stageTime >= waveSchedule[this.waveCursor].t
    ) {
      const entry = waveSchedule[this.waveCursor++];
      this.spawnSquad(entry.kind, entry.count);
    }

    // Garden hazards
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.spawnGardenHazard();
      this.hazardTimer = Math.max(3.0, 5.2 - this.gardenId * 0.6);
    }

    // Spawn Guardian at stageDurationTarget when clear (or force arrival after +6s grace)
    if (
      (this.stageTime >= this.stageDurationTarget &&
        this.enemies.length <= 1) ||
      this.stageTime >= this.stageDurationTarget + 6
    ) {
      this.spawnGuardian();
    }
  }

  private spawnSquad(kind: EnemyArchetype, count: number): void {
    for (let i = 0; i < count; i++) {
      const x = ((i + 1) / (count + 1)) * (PS_W - 140) + 70;
      const y = -34 - i * 28;
      const hpScale = 1 + (this.gardenId - 1) * 0.35;
      const baseHp =
        kind === "censer" || kind === "choir" ? 16 : kind === "jelly" ? 10 : 6;
      this.enemies.push({
        id: this.nextId++,
        kind,
        x,
        y,
        vx: (Math.random() - 0.5) * 35,
        vy: kind === "censer" || kind === "choir" ? 42 : 70,
        r: kind === "censer" || kind === "choir" ? 24 : 18,
        hp: Math.round(baseHp * hpScale),
        maxHp: Math.round(baseHp * hpScale),
        shootTimer: 0.7 + i * 0.35,
        phaseTimer: 0,
        spinAngle: Math.random() * TAU,
        hitFlash: 0,
        pearlDrop: kind === "censer" || kind === "choir" ? 5 : 2,
        scoreValue: kind === "censer" || kind === "choir" ? 450 : 220,
      });
    }
  }

  private spawnGardenHazard(): void {
    if (this.gardenId === 1) {
      this.hazards.push({
        id: this.nextId++,
        kind: "sporeMine",
        x: 90 + Math.random() * (PS_W - 180),
        y: 90 + Math.random() * (PS_H * 0.45),
        x2: 0,
        y2: 0,
        r: 22,
        state: "telegraph",
        timer: 1.4,
        maxTimer: 1.4,
        rotation: 0,
      });
      this.pendingEvents.push({ type: "hazardWarn" });
    } else if (this.gardenId === 2) {
      const vertical = Math.random() < 0.6;
      const x1 = vertical ? 80 + Math.random() * (PS_W - 160) : 0;
      const y1 = vertical ? 0 : 110 + Math.random() * (PS_H - 220);
      const x2 = vertical ? x1 : PS_W;
      const y2 = vertical ? PS_H : y1;
      this.hazards.push({
        id: this.nextId++,
        kind: "vineBeam",
        x: x1,
        y: y1,
        x2,
        y2,
        r: 26,
        state: "telegraph",
        timer: 1.55,
        maxTimer: 1.55,
        rotation: 0,
      });
      this.pendingEvents.push({ type: "hazardWarn" });
    } else {
      this.hazards.push({
        id: this.nextId++,
        kind: "chronoEddy",
        x: 130 + Math.random() * (PS_W - 260),
        y: 130 + Math.random() * (PS_H * 0.48),
        x2: 0,
        y2: 0,
        r: 72,
        state: "active",
        timer: 6.5,
        maxTimer: 6.5,
        rotation: 0,
      });
    }
  }

  private stepHazards(dt: number): void {
    const diff = DIFFICULTIES[this.settings.difficulty];
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;
      h.rotation += dt * 1.8;

      if (h.kind === "sporeMine") {
        if (h.state === "telegraph" && h.timer <= 0) {
          this.pendingEvents.push({ type: "hazardFire" });
          const count = Math.max(6, 8 + diff.bulletDensityDelta);
          for (let k = 0; k < count; k++) {
            const a = (k / count) * TAU + h.rotation;
            this.spawnEnemyBullet(
              h.x,
              h.y,
              Math.cos(a) * 165 * diff.bulletSpeedScale,
              Math.sin(a) * 165 * diff.bulletSpeedScale,
              "petal",
              0x5eead4,
              7,
            );
          }
          this.burstParticles(h.x, h.y, 0x5eead4, 12, true);
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === "vineBeam") {
        if (h.state === "telegraph" && h.timer <= 0) {
          h.state = "active";
          h.timer = 0.75;
          h.maxTimer = 0.75;
          this.pendingEvents.push({ type: "hazardFire" });
          this.addShake(0.28);
        } else if (h.state === "active") {
          const dSq = pointSegDistSq(
            this.player.x,
            this.player.y,
            h.x,
            h.y,
            h.x2,
            h.y2,
          );
          const hitR = h.r + this.player.hitboxRadius;
          if (dSq < hitR * hitR) {
            this.hitPlayer();
          }
          if (h.timer <= 0) {
            this.hazards.splice(i, 1);
          }
        }
      } else if (h.kind === "chronoEddy") {
        // Gently curves enemy bullets passing near it
        for (const b of this.bullets) {
          if (!b.fromEnemy) continue;
          const dx = h.x - b.x;
          const dy = h.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d > 10 && d < h.r) {
            b.vx += (-dy / d) * 85 * dt;
            b.vy += (dx / d) * 85 * dt;
          }
        }
        if (h.timer <= 0) {
          this.spawnPearl(h.x, h.y, true);
          this.hazards.splice(i, 1);
        }
      }
    }
  }

  private stepEnemies(dt: number): void {
    const diff = DIFFICULTIES[this.settings.difficulty];

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.phaseTimer += dt;
      e.spinAngle += dt * 1.9;

      // Smooth choreographed sway
      if (e.kind === "butterfly" || e.kind === "wisp") {
        e.vx = Math.sin(e.phaseTimer * 2.4 + e.id) * 68;
      }
      e.x = clamp(e.x + e.vx * dt, 30, PS_W - 30);
      e.y += e.vy * dt;

      if (e.y > PS_H + 50) {
        this.enemies.splice(i, 1);
        continue;
      }

      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && e.y > 24 && e.y < PS_H - 140) {
        const spd = 175 * diff.bulletSpeedScale;
        const toPlayer = Math.atan2(this.player.y - e.y, this.player.x - e.x);

        if (e.kind === "wisp") {
          e.shootTimer = 1.25;
          for (let k = -1; k <= 1; k++) {
            const a = toPlayer + k * 0.24;
            this.spawnEnemyBullet(
              e.x,
              e.y,
              Math.cos(a) * spd,
              Math.sin(a) * spd,
              "orb",
              0x5eead4,
              6,
            );
          }
        } else if (e.kind === "jelly" || e.kind === "choir") {
          e.shootTimer = e.kind === "choir" ? 1.35 : 1.75;
          const petals = Math.max(
            5,
            (e.kind === "choir" ? 10 : 6) + diff.bulletDensityDelta,
          );
          for (let k = 0; k < petals; k++) {
            const a = e.spinAngle + (k / petals) * TAU;
            this.spawnEnemyBullet(
              e.x,
              e.y,
              Math.cos(a) * spd * 0.88,
              Math.sin(a) * spd * 0.88,
              "petal",
              e.kind === "choir" ? 0xc084fc : 0x2dd4bf,
              6.5,
            );
          }
        } else if (e.kind === "moth" || e.kind === "striker") {
          e.shootTimer = 1.15;
          const fan = Math.max(
            3,
            (e.kind === "striker" ? 5 : 3) + diff.bulletDensityDelta,
          );
          for (let k = 0; k < fan; k++) {
            const a = toPlayer + (k - (fan - 1) / 2) * 0.18;
            this.spawnEnemyBullet(
              e.x,
              e.y,
              Math.cos(a) * spd * 1.12,
              Math.sin(a) * spd * 1.12,
              "diamond",
              0xfb7185,
              6,
            );
          }
        } else {
          // censer / butterfly
          e.shootTimer = 1.45;
          const count = Math.max(6, 8 + diff.bulletDensityDelta);
          for (let k = 0; k < count; k++) {
            const a = e.spinAngle + (k / count) * TAU;
            this.spawnEnemyBullet(
              e.x,
              e.y,
              Math.cos(a) * spd * 0.95,
              Math.sin(a) * spd * 0.95,
              "petal",
              this.gardenId === 2 ? 0xf43f5e : 0xa78bfa,
              6.5,
            );
          }
        }
      }

      // Collision with player hitbox
      if (
        (e.x - this.player.x) ** 2 + (e.y - this.player.y) ** 2 <
        (e.r + this.player.hitboxRadius) ** 2
      ) {
        this.hitPlayer();
      }
    }
  }

  private spawnGuardian(): void {
    const gDef = GARDENS[this.gardenId];
    const maxHp = 220 + (this.gardenId - 1) * 110;
    const wpHp = 26 + (this.gardenId - 1) * 12;

    this.guardian = {
      gardenId: this.gardenId,
      name: gDef.guardianName,
      title: gDef.guardianTitle,
      x: PS_W * 0.5,
      y: -90,
      targetX: PS_W * 0.5,
      targetY: 130,
      r: 44,
      hp: maxHp,
      maxHp,
      phase: 1,
      maxPhases: this.gardenId === 3 ? 3 : 2,
      wingCount: gDef.wingCount,
      wingSpread: 1,
      wingPulse: 0,
      patternTimer: 1.0,
      spiralAngle: 0,
      hitFlash: 0,
      invulnTimer: 1.4,
      weakPoints: [
        {
          id: "left",
          offsetX: -94,
          offsetY: 16,
          r: 20,
          hp: wpHp,
          maxHp: wpHp,
          broken: false,
          hitFlash: 0,
        },
        {
          id: "right",
          offsetX: 94,
          offsetY: 16,
          r: 20,
          hp: wpHp,
          maxHp: wpHp,
          broken: false,
          hitFlash: 0,
        },
      ],
    };

    this.pendingEvents.push({ type: "guardianArrive" });
    this.setBanner(
      `${gDef.guardianName}, ${gDef.guardianTitle.toUpperCase()}`,
      "Strike the glowing Wing Cores!",
      "rose",
      3.6,
    );
  }

  private stepGuardian(dt: number): void {
    const g = this.guardian;
    if (!g) return;

    const diff = DIFFICULTIES[this.settings.difficulty];
    g.hitFlash = Math.max(0, g.hitFlash - dt);
    g.invulnTimer = Math.max(0, g.invulnTimer - dt);
    g.wingPulse += dt * 3.2;
    g.spiralAngle += dt * (1.2 + g.phase * 0.55);

    for (const wp of g.weakPoints) {
      wp.hitFlash = Math.max(0, wp.hitFlash - dt);
    }

    // Hover & figure-eight drift
    g.targetX = PS_W * 0.5 + Math.sin(this.stageTime * 0.75) * 180;
    g.targetY = 128 + Math.sin(this.stageTime * 1.4) * 26;
    g.x += (g.targetX - g.x) * (1 - Math.exp(-3.2 * dt));
    g.y += (g.targetY - g.y) * (1 - Math.exp(-3.2 * dt));

    if (g.invulnTimer > 0) return;

    g.patternTimer -= dt;
    if (g.patternTimer <= 0) {
      const spd = (175 + g.phase * 22) * diff.bulletSpeedScale;
      const toPlayer = Math.atan2(this.player.y - g.y, this.player.x - g.x);
      const wingColorA = GARDENS[g.gardenId].wingColorA;
      const wingColorB = GARDENS[g.gardenId].wingColorB;

      if (g.phase === 1) {
        g.patternTimer = 0.72;
        const petals = Math.max(
          6,
          8 + g.gardenId * 2 + diff.bulletDensityDelta,
        );
        for (let k = 0; k < petals; k++) {
          const a = g.spiralAngle + (k / petals) * TAU;
          this.spawnEnemyBullet(
            g.x,
            g.y + 10,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            "petal",
            wingColorA,
            6.5,
          );
        }
        // Wingtip aimed bursts
        for (const wp of g.weakPoints) {
          if (wp.broken) continue;
          const wx = g.x + wp.offsetX;
          const wy = g.y + wp.offsetY;
          const wa = Math.atan2(this.player.y - wy, this.player.x - wx);
          for (const off of [-0.18, 0, 0.18]) {
            this.spawnEnemyBullet(
              wx,
              wy,
              Math.cos(wa + off) * spd * 1.15,
              Math.sin(wa + off) * spd * 1.15,
              "orb",
              wingColorB,
              5.5,
            );
          }
        }
      } else if (g.phase === 2) {
        g.patternTimer = 0.48;
        // Counter-rotating dual petal mandala
        const arms = Math.max(5, 6 + diff.bulletDensityDelta);
        for (let k = 0; k < arms; k++) {
          const a1 = g.spiralAngle + (k / arms) * TAU;
          const a2 = -g.spiralAngle * 1.2 + (k / arms) * TAU;
          this.spawnEnemyBullet(
            g.x,
            g.y,
            Math.cos(a1) * spd,
            Math.sin(a1) * spd,
            "petal",
            wingColorA,
            7,
          );
          this.spawnEnemyBullet(
            g.x,
            g.y,
            Math.cos(a2) * spd * 0.82,
            Math.sin(a2) * spd * 0.82,
            "diamond",
            wingColorB,
            6,
          );
        }
        if (Math.random() < 0.25) {
          for (const off of [-0.25, 0, 0.25]) {
            this.spawnEnemyBullet(
              g.x,
              g.y + 18,
              Math.cos(toPlayer + off) * spd * 1.25,
              Math.sin(toPlayer + off) * spd * 1.25,
              "orb",
              0xffffff,
              6,
            );
          }
        }
      } else {
        // Phase 3 Finale (Garden 3 Nyxalia)
        g.patternTimer = 0.38;
        const arms = Math.max(6, 8 + diff.bulletDensityDelta);
        for (let k = 0; k < arms; k++) {
          const a = g.spiralAngle * 1.4 + (k / arms) * TAU;
          this.spawnEnemyBullet(
            g.x,
            g.y,
            Math.cos(a) * spd * 1.05,
            Math.sin(a) * spd * 1.05,
            "petal",
            0xc084fc,
            7,
          );
          this.spawnEnemyBullet(
            g.x,
            g.y,
            Math.cos(-a) * spd * 0.85,
            Math.sin(-a) * spd * 0.85,
            "diamond",
            0x67e8f9,
            6,
          );
        }
      }
    }
  }

  private damageGuardian(dmg: number): void {
    const g = this.guardian;
    if (!g) return;
    g.hp = Math.max(0, g.hp - dmg);
    g.hitFlash = 0.08;
    this.addScore(
      Math.round(
        20 * this.multiplier * DIFFICULTIES[this.settings.difficulty].scoreMult,
      ),
    );

    const hpPct = g.hp / g.maxHp;
    if (g.phase === 1 && hpPct <= 0.55) {
      g.phase = 2;
      g.wingSpread = 1.28;
      this.triggerGuardianPhaseShift(g);
    } else if (g.phase === 2 && g.maxPhases >= 3 && hpPct <= 0.3) {
      g.phase = 3;
      g.wingSpread = 1.48;
      this.triggerGuardianPhaseShift(g);
    }

    if (g.hp <= 0) {
      this.defeatGuardian(g);
    }
  }

  private triggerGuardianPhaseShift(g: PetalGuardian): void {
    g.invulnTimer = 1.0;
    this.pendingEvents.push({ type: "guardianPhase" });
    this.addShake(0.65);
    this.shockwaves.push({
      id: this.nextId++,
      x: g.x,
      y: g.y,
      startRadius: 24,
      endRadius: 340,
      color: GARDENS[g.gardenId].wingColorB,
      life: 0,
      maxLife: 0.5,
    });
    this.setBanner(
      `${g.name} • PHASE ${g.phase}`,
      "Full Petal Wing Formation!",
      "rose",
      2.6,
    );

    // Convert bullets near guardian into Radiant Pearls for breathing room
    const kept: PetalBullet[] = [];
    for (const b of this.bullets) {
      if (b.fromEnemy) {
        this.spawnPearl(b.x, b.y, false);
      } else {
        kept.push(b);
      }
    }
    this.bullets = kept;
  }

  private defeatGuardian(g: PetalGuardian): void {
    this.guardian = null;
    this.pendingEvents.push({ type: "guardianDefeat" });
    this.addShake(1.0);
    this.burstParticles(g.x, g.y, GARDENS[g.gardenId].wingColorA, 48, true);
    this.burstParticles(g.x, g.y, 0xfde047, 30, true);
    this.shockwaves.push({
      id: this.nextId++,
      x: g.x,
      y: g.y,
      startRadius: 24,
      endRadius: 460,
      color: 0xfde047,
      life: 0,
      maxLife: 0.7,
    });

    const bonus = Math.round(
      5000 * this.gardenId * DIFFICULTIES[this.settings.difficulty].scoreMult,
    );
    this.addScore(bonus);
    this.addCallout(g.x, g.y, `${g.name} BLOOMED! +${bonus}`, 0xfde047, 1.4);

    // Convert all enemy bullets into Radiant Pearls
    const kept: PetalBullet[] = [];
    for (const b of this.bullets) {
      if (b.fromEnemy) {
        this.spawnPearl(b.x, b.y, true);
      } else {
        kept.push(b);
      }
    }
    this.bullets = kept;
    for (let k = 0; k < 14; k++) {
      this.spawnPearl(
        g.x + (Math.random() - 0.5) * 140,
        g.y + (Math.random() - 0.5) * 100,
        true,
      );
    }

    // Complete stage or campaign!
    const outcome =
      this.campaignMode && this.gardenId === 3 ? "victory" : "stageClear";
    this.finishStage(outcome);
  }

  private finishStage(outcome: "stageClear" | "victory" | "gameover"): void {
    this.phase = outcome;
    const isNewBest = this.score > this.bestScore;
    if (isNewBest) this.bestScore = this.score;

    if (outcome === "victory") {
      this.pendingEvents.push({ type: "victory" });
    } else if (outcome === "stageClear") {
      this.pendingEvents.push({ type: "stageClear" });
    } else {
      this.pendingEvents.push({ type: "gameover" });
    }

    const rankScore =
      (outcome === "gameover" ? 0 : 40) +
      Math.min(30, this.grazesCountScore()) +
      Math.min(20, this.lives * 6) +
      Math.min(10, Math.floor(this.peakCombo / 4));
    const rank: StageRunStats["rank"] =
      outcome === "gameover"
        ? "C"
        : rankScore >= 85
          ? "S"
          : rankScore >= 70
            ? "A"
            : rankScore >= 55
              ? "B"
              : "C";

    this.runStats = {
      gardenId: this.gardenId,
      gardenName: GARDENS[this.gardenId].name,
      outcome,
      score: this.score,
      bestScore: this.bestScore,
      isNewBest,
      pearls: this.pearlCount,
      grazes: this.grazeCount,
      peakCombo: this.peakCombo,
      clearTime: Math.round(this.stageTime * 10) / 10,
      livesRemaining: this.lives,
      rank,
      timestamp: Date.now(),
    };
  }

  private grazesCountScore(): number {
    return Math.floor(this.grazeCount * 0.9);
  }

  private spawnEnemyBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    shape: BulletShape,
    color: number,
    r: number,
  ): void {
    if (this.bullets.length > 420) return;
    this.bullets.push({
      id: this.nextId++,
      x,
      y,
      vx,
      vy,
      ax: 0,
      ay: 0,
      r,
      fromEnemy: true,
      shape,
      color,
      rot: Math.atan2(vy, vx) + Math.PI / 2,
      life: 7.5,
      maxLife: 7.5,
      damage: 1,
      piercing: false,
      grazed: false,
    });
  }

  private stepBullets(cDt: number, worldDt: number): void {
    const p = this.player;
    const nextBullets: PetalBullet[] = [];

    for (const b of this.bullets) {
      const dt = b.fromEnemy ? worldDt : cDt;
      b.vx += b.ax * dt;
      b.vy += b.ay * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.fromEnemy) {
        b.rot = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      }

      if (
        b.life <= 0 ||
        b.x < -40 ||
        b.x > PS_W + 40 ||
        b.y < -40 ||
        b.y > PS_H + 40
      ) {
        continue;
      }

      if (!b.fromEnemy) {
        let consumed = false;

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < (b.r + e.r) ** 2) {
            e.hp -= b.damage;
            e.hitFlash = 0.08;
            this.burstParticles(b.x, b.y, b.color, 3, false);
            if (e.hp <= 0) {
              this.destroyEnemy(e);
              this.enemies.splice(j, 1);
            }
            if (!b.piercing) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) continue;

        if (this.guardian && this.guardian.invulnTimer <= 0) {
          const g = this.guardian;
          let hitWp = false;
          for (const wp of g.weakPoints) {
            if (wp.broken) continue;
            const wx = g.x + wp.offsetX;
            const wy = g.y + wp.offsetY;
            if ((b.x - wx) ** 2 + (b.y - wy) ** 2 < (b.r + wp.r) ** 2) {
              hitWp = true;
              wp.hp -= b.damage;
              wp.hitFlash = 0.08;
              this.damageGuardian(b.damage * 2.2);
              this.burstParticles(b.x, b.y, 0xfde047, 4, true);
              if (wp.hp <= 0 && !wp.broken) {
                wp.broken = true;
                this.addScore(600 * this.multiplier);
                this.addCallout(
                  wx,
                  wy,
                  "WING CORE SHATTERED! +600",
                  0xfde047,
                  1.15,
                );
                this.shockwaves.push({
                  id: this.nextId++,
                  x: wx,
                  y: wy,
                  startRadius: 10,
                  endRadius: 110,
                  color: 0xfde047,
                  life: 0,
                  maxLife: 0.35,
                });
                for (let k = 0; k < 6; k++) {
                  this.spawnPearl(
                    wx + (Math.random() - 0.5) * 32,
                    wy + (Math.random() - 0.5) * 32,
                    true,
                  );
                }
              }
              if (!b.piercing) consumed = true;
              break;
            }
          }
          if (consumed) continue;

          if (
            !hitWp &&
            (b.x - g.x) ** 2 + (b.y - g.y) ** 2 < (b.r + g.r) ** 2
          ) {
            this.damageGuardian(b.damage);
            this.burstParticles(
              b.x,
              b.y,
              GARDENS[g.gardenId].accentColor,
              3,
              false,
            );
            if (!b.piercing) consumed = true;
          }
        }
        if (consumed) continue;
      } else {
        const dSq = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
        const hitR = b.r * 0.65 + p.hitboxRadius;
        if (dSq < hitR * hitR) {
          this.hitPlayer();
          continue;
        }
        const grazeR = b.r + p.grazeRadius;
        if (!b.grazed && dSq < grazeR * grazeR) {
          b.grazed = true;
          this.grazeCount++;
          this.incCombo();
          const pts = Math.round(
            35 *
              this.multiplier *
              DIFFICULTIES[this.settings.difficulty].scoreMult,
          );
          this.addScore(pts);
          p.slowMeter = Math.min(100, p.slowMeter + 4.5);
          p.resonance = Math.min(100, p.resonance + 6);
          this.pendingEvents.push({ type: "graze" });
          this.burstParticles(
            (b.x + p.x) * 0.5,
            (b.y + p.y) * 0.5,
            0x67e8f9,
            3,
            false,
          );
        }
      }

      nextBullets.push(b);
    }

    this.bullets = nextBullets;
  }

  private destroyEnemy(e: PetalEnemy): void {
    this.pendingEvents.push({ type: "enemyPop" });
    this.addShake(0.18);
    this.incCombo();
    const pts = Math.round(
      e.scoreValue *
        this.multiplier *
        DIFFICULTIES[this.settings.difficulty].scoreMult,
    );
    this.addScore(pts);
    this.burstParticles(e.x, e.y, GARDENS[this.gardenId].accentColor, 14, true);
    this.shockwaves.push({
      id: this.nextId++,
      x: e.x,
      y: e.y,
      startRadius: 8,
      endRadius: 56,
      color: GARDENS[this.gardenId].accentColor,
      life: 0,
      maxLife: 0.28,
    });
    this.addCallout(e.x, e.y - 10, `+${pts}`, 0xe0f2fe, 0.95);

    for (let k = 0; k < e.pearlDrop; k++) {
      this.spawnPearl(
        e.x + (Math.random() - 0.5) * 28,
        e.y + (Math.random() - 0.5) * 28,
        false,
      );
    }

    if (Math.random() < 0.24) {
      const kinds: PowerupKind[] = ["lance", "drones", "shield", "burst"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.pickups.push({
        id: this.nextId++,
        kind,
        x: e.x,
        y: e.y,
        vy: 68,
        r: 15,
        life: 10,
        pulse: 0,
      });
    }
  }

  private spawnPearl(x: number, y: number, isLarge: boolean): void {
    if (this.pearls.length > 220) return;
    this.pearls.push({
      id: this.nextId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 55,
      vy: -35 + Math.random() * 25,
      value: isLarge ? 50 : 18,
      isLarge,
      life: 10,
    });
  }

  private stepPearlsAndPickups(cDt: number, worldDt: number): void {
    const p = this.player;

    for (let i = this.pearls.length - 1; i >= 0; i--) {
      const pr = this.pearls[i];
      pr.life -= cDt;
      if (pr.life <= 0 || pr.y > PS_H + 40) {
        this.pearls.splice(i, 1);
        continue;
      }

      const dx = p.x - pr.x;
      const dy = p.y - pr.y;
      const d = Math.hypot(dx, dy) || 1;
      const pullRadius = p.slowTimeActive || p.y < 160 ? 220 : 120;
      if (d < pullRadius) {
        const pull = 440;
        pr.x += (dx / d) * pull * cDt;
        pr.y += (dy / d) * pull * cDt;
      } else {
        pr.vy = Math.min(130, pr.vy + 140 * worldDt);
        pr.x += pr.vx * worldDt;
        pr.y += pr.vy * worldDt;
      }

      if (d < 22) {
        this.pearlCount += pr.isLarge ? 3 : 1;
        this.addScore(Math.round(pr.value * this.multiplier));
        p.slowMeter = Math.min(100, p.slowMeter + (pr.isLarge ? 5 : 2));
        p.resonance = Math.min(100, p.resonance + (pr.isLarge ? 7 : 3));
        this.pendingEvents.push({ type: "pearl" });
        this.pearls.splice(i, 1);
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= cDt;
      pk.pulse += cDt * 5;
      pk.y += pk.vy * worldDt;
      if (pk.life <= 0 || pk.y > PS_H + 40) {
        this.pickups.splice(i, 1);
        continue;
      }
      if ((pk.x - p.x) ** 2 + (pk.y - p.y) ** 2 < (pk.r + 22) ** 2) {
        this.applyPowerup(pk.kind, pk.x, pk.y);
        this.pickups.splice(i, 1);
      }
    }
  }

  private applyPowerup(kind: PowerupKind, x: number, y: number): void {
    const p = this.player;
    const info = POWERUP_INFO[kind];
    this.pendingEvents.push({ type: "powerup", kind });
    this.burstParticles(x, y, info.color, 14, true);
    this.addCallout(x, y - 14, info.label, info.color, 1.15);

    if (kind === "lance") {
      p.activeLance = 10;
    } else if (kind === "drones") {
      p.activeDrones = 11;
    } else if (kind === "shield") {
      p.shieldPetals = Math.min(3, p.shieldPetals + 2);
      p.activeShieldTimer = 16;
    } else {
      this.unleashStormBurst();
    }
  }

  private hitPlayer(): void {
    const p = this.player;
    if (p.invincible > 0) return;

    if (p.shieldPetals > 0) {
      p.shieldPetals--;
      p.invincible = 1.25;
      this.pendingEvents.push({ type: "shieldAbsorb" });
      this.addShake(0.45);
      this.shockwaves.push({
        id: this.nextId++,
        x: p.x,
        y: p.y,
        startRadius: 16,
        endRadius: 170,
        color: 0x5eead4,
        life: 0,
        maxLife: 0.35,
      });
      this.addCallout(p.x, p.y - 24, "SHIELD BLOSSOM!", 0x5eead4, 1.15);
      // Clear close enemy bullets on shield shatter
      this.bullets = this.bullets.filter(
        (b) => !b.fromEnemy || (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > 170 * 170,
      );
      return;
    }

    this.lives--;
    p.invincible = 2.2;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.addShake(0.85);
    this.burstParticles(p.x, p.y, 0xfb7185, 24, true);
    this.shockwaves.push({
      id: this.nextId++,
      x: p.x,
      y: p.y,
      startRadius: 12,
      endRadius: 150,
      color: 0xf43f5e,
      life: 0,
      maxLife: 0.4,
    });

    // Clear close bullets on hit so no double-hit
    this.bullets = this.bullets.filter(
      (b) => !b.fromEnemy || (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > 150 * 150,
    );

    if (this.lives <= 0) {
      this.finishStage("gameover");
    } else {
      this.pendingEvents.push({ type: "hit" });
    }
  }

  private addScore(pts: number): void {
    this.score += pts;
    if (this.score > this.bestScore) this.bestScore = this.score;
  }

  private incCombo(): void {
    this.combo++;
    this.peakCombo = Math.max(this.peakCombo, this.combo);
    this.comboTimer = 2.8;
    this.multiplier = Math.min(8, 1 + Math.floor(this.combo / 8));
  }

  private addShake(amount: number): void {
    this.shakeAmount = Math.min(
      1.2,
      this.shakeAmount + amount * this.settings.screenShake,
    );
  }

  private setBanner(
    title: string,
    subtitle: string,
    tone: "pearl" | "rose" | "gold",
    timer: number,
  ): void {
    this.banner = { title, subtitle, tone, timer };
  }

  private burstParticles(
    x: number,
    y: number,
    color: number,
    count: number,
    isPetal: boolean,
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 260) break;
      const a = Math.random() * TAU;
      const sp = 45 + Math.random() * 145;
      this.particles.push({
        id: this.nextId++,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 4 + Math.random() * 4,
        color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        rot: Math.random() * TAU,
        rotSpeed: (Math.random() - 0.5) * 6,
        isPetal,
      });
    }
  }

  private addCallout(
    x: number,
    y: number,
    text: string,
    color: number,
    scale = 1,
  ): void {
    if (this.callouts.length > 12) this.callouts.shift();
    this.callouts.push({
      id: this.nextId++,
      x,
      y,
      vy: -36,
      text,
      color,
      scale,
      life: 0,
      maxLife: 0.95,
    });
  }

  private stepVisualFx(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife || pt.y > PS_H + 30) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.rotSpeed * dt;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life += dt;
      if (s.life >= s.maxLife) this.shockwaves.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y += c.vy * dt;
      if (c.life >= c.maxLife) this.callouts.splice(i, 1);
    }
  }

  public getHudSnapshot(): PetalHudSnapshot {
    const gDef = GARDENS[this.gardenId];
    return {
      phase: this.phase,
      gardenId: this.gardenId,
      gardenName: gDef.name,
      gardenSubtitle: gDef.subtitle,
      score: this.score,
      bestScore: this.bestScore,
      pearls: this.pearlCount,
      grazes: this.grazeCount,
      combo: this.combo,
      multiplier: this.multiplier,
      lives: this.lives,
      maxLives: this.maxLives,
      slowMeter: Math.round(this.player.slowMeter),
      slowTimeActive: this.player.slowTimeActive,
      resonance: Math.round(this.player.resonance),
      activeLance: Math.round(this.player.activeLance * 10) / 10,
      activeDrones: Math.round(this.player.activeDrones * 10) / 10,
      shieldPetals: this.player.shieldPetals,
      stageTime: Math.round(this.stageTime * 10) / 10,
      stageProgress: this.guardian
        ? 1
        : clamp(this.stageTime / this.stageDurationTarget, 0, 1),
      guardian: this.guardian
        ? {
            name: this.guardian.name,
            title: this.guardian.title,
            hp: Math.ceil(this.guardian.hp),
            maxHp: this.guardian.maxHp,
            phase: this.guardian.phase,
            maxPhases: this.guardian.maxPhases,
          }
        : null,
      banner: this.banner
        ? {
            title: this.banner.title,
            subtitle: this.banner.subtitle,
            tone: this.banner.tone,
          }
        : null,
      runStats: this.runStats,
    };
  }
}
