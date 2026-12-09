import {
  ARENA_RADIUS,
  BASE_SPEED,
  BOOST_DRAIN_PER_SEC,
  BOOST_REGEN_PER_SEC,
  BOOST_SPEED,
  BOUNDARY_WARNING_DISTANCE,
  LENGTH_MILESTONES,
  MAX_RENDERED_SEGMENTS,
  MIN_BOOST_TO_START,
  RIVAL_ARCHETYPES,
  RIVAL_COUNT,
  SKINS,
  TRAIL_STEP_PX,
} from "@/lib/starwyrm/constants";
import type {
  BlackHoleEddy,
  ControlInput,
  FloatingCallout,
  FoodItem,
  FoodKind,
  GamePhase,
  GameSettings,
  HazardMine,
  HudSnapshot,
  LeaderboardEntry,
  MinimapBlip,
  RunSummary,
  ShockwaveRing,
  SimEvent,
  SimParticle,
  SolarFlare,
  WormEntity,
} from "@/types/starwyrm";

const TAU = Math.PI * 2;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function normalizeAngle(a: number): number {
  let r = a % TAU;
  if (r > Math.PI) r -= TAU;
  if (r < -Math.PI) r += TAU;
  return r;
}

function angleDiff(from: number, to: number): number {
  return normalizeAngle(to - from);
}

function distSq(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return distSq(px, py, x1, y1);
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const cx = x1 + t * vx;
  const cy = y1 + t * vy;
  return distSq(px, py, cx, cy);
}

function randomInCircle(
  maxRadius: number,
  minRadius = 0,
): { x: number; y: number } {
  const angle = Math.random() * TAU;
  const rSq =
    minRadius * minRadius +
    Math.random() * (maxRadius * maxRadius - minRadius * minRadius);
  const r = Math.sqrt(Math.max(0, rSq));
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
}

function massToLength(mass: number): number {
  return Math.max(8, Math.floor(8 + mass / 16));
}

function massToHeadRadius(mass: number): number {
  return Math.min(34, 13.5 + Math.sqrt(Math.max(40, mass)) * 0.22);
}

export class StarwyrmWorld {
  public phase: GamePhase = "title";
  public worms: WormEntity[] = [];
  public foods: FoodItem[] = [];
  public mines: HazardMine[] = [];
  public flares: SolarFlare[] = [];
  public eddies: BlackHoleEddy[] = [];
  public particles: SimParticle[] = [];
  public callouts: FloatingCallout[] = [];
  public shockwaves: ShockwaveRing[] = [];
  public pendingEvents: SimEvent[] = [];

  public cameraX = 0;
  public cameraY = 0;
  public cameraZoom = 1;
  public shakeAmount = 0;

  public runTime = 0;
  public intensity = 1;
  public peakIntensity = 1;
  public hazardsSurvived = 0;
  public crownOwnerId: number | null = null;
  public crownEventActive = false;
  public crownEventTimer = 0;
  public nextCrownEventIn = 26;
  public nextFlareIn = 7;
  public rivalRespawnTimers: number[] = [];

  public bestScore = 0;
  public bestLength = 14;
  public runSummary: RunSummary | null = null;

  private nextId = 1;
  private achievedMilestones = new Set<number>();
  private nearMissCooldowns = new Map<string, number>();
  private activeBanner: {
    title: string;
    subtitle: string;
    tone: "gold" | "cyan" | "rose";
    timer: number;
  } | null = null;

  private settings: GameSettings;

  constructor(settings: GameSettings, bestScore = 0, bestLength = 14) {
    this.settings = settings;
    this.bestScore = bestScore;
    this.bestLength = bestLength;
    this.initTitleDemo();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    const player = this.getPlayer();
    if (player) {
      const skin = SKINS[settings.skinId];
      player.headColor = skin.headColor;
      player.primaryColor = skin.primaryColor;
      player.secondaryColor = skin.secondaryColor;
      player.accentColor = skin.accentColor;
      player.glowColor = skin.glowColor;
      player.eyeColor = skin.eyeColor;
    }
  }

  public getPlayer(): WormEntity | undefined {
    return this.worms.find((w) => w.isPlayer);
  }

  public initTitleDemo(): void {
    this.resetWorldEntities();
    this.phase = "title";
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraZoom = 0.85;

    for (let i = 0; i < 6; i++) {
      const pos = randomInCircle(ARENA_RADIUS * 0.68);
      const mass = 140 + i * 75;
      this.worms.push(this.createRivalWorm(i, pos.x, pos.y, mass));
    }
    this.populateInitialEcology();
    this.updateCrownOwner(0);
  }

  public startRun(settings: GameSettings): void {
    this.settings = settings;
    this.resetWorldEntities();
    this.phase = "playing";
    this.runTime = 0;
    this.intensity = 1;
    this.peakIntensity = 1;
    this.hazardsSurvived = 0;
    this.crownOwnerId = null;
    this.crownEventActive = false;
    this.crownEventTimer = 0;
    this.nextCrownEventIn = 26;
    this.nextFlareIn = 6.5;
    this.runSummary = null;
    this.achievedMilestones.clear();
    this.nearMissCooldowns.clear();

    const skin = SKINS[settings.skinId];
    const startAngle = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
    const player = this.createWorm({
      name: "YOU",
      isPlayer: true,
      x: 0,
      y: 0,
      angle: startAngle,
      mass: 112,
      headColor: skin.headColor,
      primaryColor: skin.primaryColor,
      secondaryColor: skin.secondaryColor,
      accentColor: skin.accentColor,
      glowColor: skin.glowColor,
      eyeColor: skin.eyeColor,
      aiPersonality: "opportunist",
      spawnShield: 3.0,
    });
    this.worms.push(player);

    // Balanced spread of rivals: smaller prey + mid rivals + 1 early crown leader
    const rivalMasses = [64, 80, 92, 135, 220, 320, 480];
    for (let i = 0; i < RIVAL_COUNT; i++) {
      const pos = this.findSafeSpawn(550, ARENA_RADIUS * 0.78);
      const rival = this.createRivalWorm(
        i,
        pos.x,
        pos.y,
        rivalMasses[i % rivalMasses.length],
      );
      if (i === RIVAL_COUNT - 1) {
        rival.score = 320; // Initial Crown target to chase!
      } else {
        rival.score = Math.floor(rival.mass * 0.6);
      }
      this.worms.push(rival);
    }

    this.populateInitialEcology();
    this.updateCrownOwner(0);
    this.cameraX = player.x;
    this.cameraY = player.y;
    this.cameraZoom = 1;

    this.setBanner(
      "STARWYRM ARENA",
      "Devour motes, sever smaller rivals & claim the Cosmic Crown!",
      "cyan",
      3.5,
    );
  }

  private resetWorldEntities(): void {
    this.worms = [];
    this.foods = [];
    this.mines = [];
    this.flares = [];
    this.eddies = [];
    this.particles = [];
    this.callouts = [];
    this.shockwaves = [];
    this.pendingEvents = [];
    this.rivalRespawnTimers = [];
    this.shakeAmount = 0;
    this.activeBanner = null;
  }

  private createWorm(opts: {
    name: string;
    isPlayer: boolean;
    x: number;
    y: number;
    angle: number;
    mass: number;
    headColor: number;
    primaryColor: number;
    secondaryColor: number;
    accentColor: number;
    glowColor: number;
    eyeColor: number;
    aiPersonality: WormEntity["aiPersonality"];
    spawnShield: number;
  }): WormEntity {
    const length = massToLength(opts.mass);
    const headRadius = massToHeadRadius(opts.mass);
    const trail: Array<{ x: number; y: number }> = [];
    const totalTrailPts =
      Math.ceil((length * headRadius * 1.25) / TRAIL_STEP_PX) + 12;
    const backX = -Math.cos(opts.angle);
    const backY = -Math.sin(opts.angle);
    for (let i = 0; i < totalTrailPts; i++) {
      trail.push({
        x: opts.x + backX * i * TRAIL_STEP_PX,
        y: opts.y + backY * i * TRAIL_STEP_PX,
      });
    }

    const worm: WormEntity = {
      id: this.nextId++,
      name: opts.name,
      isPlayer: opts.isPlayer,
      alive: true,
      x: opts.x,
      y: opts.y,
      angle: opts.angle,
      targetAngle: opts.angle,
      speed: BASE_SPEED,
      mass: opts.mass,
      length,
      score: 0,
      bountyCaptures: 0,
      crownTime: 0,
      boostEnergy: 100,
      maxBoost: 100,
      boosting: false,
      boostCooldown: 0,
      spawnShield: opts.spawnShield,
      severInvuln: 0,
      headRadius,
      mouthOpen: 0,
      headColor: opts.headColor,
      primaryColor: opts.primaryColor,
      secondaryColor: opts.secondaryColor,
      accentColor: opts.accentColor,
      glowColor: opts.glowColor,
      eyeColor: opts.eyeColor,
      trail,
      segments: [],
      aiPersonality: opts.aiPersonality,
      aiRetargetTimer: 0,
      aiWanderAngle: opts.angle,
      aiFleeTimer: 0,
    };
    this.rebuildSegments(worm);
    return worm;
  }

  private createRivalWorm(
    archetypeIdx: number,
    x: number,
    y: number,
    mass: number,
  ): WormEntity {
    const arch = RIVAL_ARCHETYPES[archetypeIdx % RIVAL_ARCHETYPES.length];
    return this.createWorm({
      name: arch.name,
      isPlayer: false,
      x,
      y,
      angle: Math.random() * TAU - Math.PI,
      mass,
      headColor: arch.headColor,
      primaryColor: arch.primaryColor,
      secondaryColor: arch.secondaryColor,
      accentColor: arch.accentColor,
      glowColor: arch.glowColor,
      eyeColor: arch.eyeColor,
      aiPersonality: arch.personality,
      spawnShield: 1.8,
    });
  }

  private findSafeSpawn(
    minDistFromPlayer: number,
    maxArenaDist: number,
  ): { x: number; y: number } {
    const player = this.getPlayer();
    for (let attempt = 0; attempt < 25; attempt++) {
      const p = randomInCircle(maxArenaDist);
      if (
        player &&
        distSq(p.x, p.y, player.x, player.y) <
          minDistFromPlayer * minDistFromPlayer
      ) {
        continue;
      }
      let hazardTooClose = false;
      for (const m of this.mines) {
        if (distSq(p.x, p.y, m.x, m.y) < 160 * 160) {
          hazardTooClose = true;
          break;
        }
      }
      if (hazardTooClose) continue;
      for (const e of this.eddies) {
        if (
          distSq(p.x, p.y, e.x, e.y) <
          (e.coreRadius + 150) * (e.coreRadius + 150)
        ) {
          hazardTooClose = true;
          break;
        }
      }
      if (!hazardTooClose) return p;
    }
    return randomInCircle(maxArenaDist);
  }

  private populateInitialEcology(): void {
    for (let i = 0; i < 230; i++) {
      const p = randomInCircle(ARENA_RADIUS - 110);
      this.spawnFood("mote", p.x, p.y);
    }
    for (let i = 0; i < 4; i++) {
      this.spawnRiskRewardArc();
    }
    for (let i = 0; i < 8; i++) {
      const p = randomInCircle(ARENA_RADIUS - 220);
      this.spawnFood("comet", p.x, p.y);
    }
    for (let i = 0; i < 16; i++) {
      const p = randomInCircle(ARENA_RADIUS - 160);
      this.spawnFood("asteroidSmall", p.x, p.y);
    }
    for (let i = 0; i < 7; i++) {
      const p = randomInCircle(ARENA_RADIUS - 220);
      this.spawnFood("asteroidLarge", p.x, p.y);
    }
    for (let i = 0; i < 3; i++) {
      const p = randomInCircle(ARENA_RADIUS - 300, 380);
      this.spawnFood("moon", p.x, p.y);
    }
    for (let i = 0; i < 8; i++) {
      const p = this.findSafeSpawn(380, ARENA_RADIUS - 240);
      this.spawnMine(p.x, p.y);
    }
    for (let i = 0; i < 3; i++) {
      const p = this.findSafeSpawn(420, ARENA_RADIUS - 360);
      this.spawnEddy(p.x, p.y);
    }
  }

  private spawnFood(
    kind: FoodKind,
    x: number,
    y: number,
    vx = 0,
    vy = 0,
  ): FoodItem {
    let radius = 8;
    let massValue = 6;
    let scoreValue = 15;
    let boostValue = 4;
    let minLengthToSwallow = 0;
    let hp = 1;
    let color = 0x67e8f9;
    let accentColor = 0xffffff;
    let ttl = -1;

    switch (kind) {
      case "mote": {
        const palette = [0x38bdf8, 0x34d399, 0xf472b6, 0xa78bfa, 0x67e8f9];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 7 + Math.random() * 2.5;
        massValue = 8;
        scoreValue = 16;
        boostValue = 5;
        break;
      }
      case "hyperMote": {
        color = 0xfacc15;
        accentColor = 0xfef08a;
        radius = 11.5;
        massValue = 20;
        scoreValue = 50;
        boostValue = 12;
        break;
      }
      case "comet": {
        const angle = Math.random() * TAU;
        const speed = 150 + Math.random() * 90;
        vx = vx || Math.cos(angle) * speed;
        vy = vy || Math.sin(angle) * speed;
        color = 0x22d3ee;
        accentColor = 0xf0abfc;
        radius = 14;
        massValue = 36;
        scoreValue = 120;
        boostValue = 24;
        break;
      }
      case "asteroidSmall": {
        const angle = Math.random() * TAU;
        const speed = 18 + Math.random() * 25;
        vx = vx || Math.cos(angle) * speed;
        vy = vy || Math.sin(angle) * speed;
        color = 0x94a3b8;
        accentColor = 0x38bdf8;
        radius = 20;
        massValue = 32;
        scoreValue = 125;
        boostValue = 16;
        minLengthToSwallow = 15;
        hp = 2;
        break;
      }
      case "asteroidLarge": {
        const angle = Math.random() * TAU;
        const speed = 10 + Math.random() * 18;
        vx = vx || Math.cos(angle) * speed;
        vy = vy || Math.sin(angle) * speed;
        color = 0x818cf8;
        accentColor = 0xe879f9;
        radius = 31;
        massValue = 54;
        scoreValue = 210;
        boostValue = 25;
        minLengthToSwallow = 36;
        hp = 3;
        break;
      }
      case "moon": {
        color = 0xfde68a;
        accentColor = 0xfffbeb;
        radius = 44;
        massValue = 98;
        scoreValue = 420;
        boostValue = 45;
        minLengthToSwallow = 54;
        hp = 4;
        break;
      }
      case "bounty": {
        color = 0xfb7185;
        accentColor = 0xfde047;
        radius = 12.5;
        massValue = 25;
        scoreValue = 75;
        boostValue = 15;
        ttl = 24;
        break;
      }
    }

    const item: FoodItem = {
      id: this.nextId++,
      kind,
      x,
      y,
      vx,
      vy,
      radius,
      massValue,
      scoreValue,
      boostValue,
      minLengthToSwallow,
      hp,
      maxHp: hp,
      color,
      accentColor,
      rotation: Math.random() * TAU,
      rotSpeed: (Math.random() - 0.5) * 1.4,
      pulsePhase: Math.random() * TAU,
      ttl,
      chipCooldown: 0,
    };
    this.foods.push(item);
    return item;
  }

  private spawnRiskRewardArc(): void {
    const center = randomInCircle(ARENA_RADIUS - 320, 260);
    const baseAngle = Math.random() * TAU;
    const arcRadius = 150 + Math.random() * 90;
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (i - count / 2) * 0.28;
      const fx = center.x + Math.cos(a) * arcRadius;
      const fy = center.y + Math.sin(a) * arcRadius;
      if (Math.hypot(fx, fy) < ARENA_RADIUS - 90) {
        this.spawnFood("hyperMote", fx, fy);
      }
    }
  }

  private spawnMine(x: number, y: number): HazardMine {
    const angle = Math.random() * TAU;
    const speed = 16 + Math.random() * 20;
    const mine: HazardMine = {
      id: this.nextId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      coreRadius: 21,
      triggerRadius: 118,
      blastRadius: 114,
      armTimer: -1,
      armDuration: 0.85,
      detonatedTimer: 0,
      pulsePhase: Math.random() * TAU,
      nearMissedPlayer: false,
      survivedByPlayer: false,
      playerTriggered: false,
    };
    this.mines.push(mine);
    return mine;
  }

  private spawnEddy(x: number, y: number): BlackHoleEddy {
    const eddy: BlackHoleEddy = {
      id: this.nextId++,
      x,
      y,
      coreRadius: 31,
      pullRadius: 235,
      pullStrength: 140 + this.intensity * 14,
      rotation: Math.random() * TAU,
      life: 0,
      maxLife: 34 + Math.random() * 14,
      nearMissedPlayer: false,
      playerWasInside: false,
      survivedByPlayer: false,
    };
    this.eddies.push(eddy);

    // Tempting accretion hyper-motes orbiting the edge!
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.random() * 0.4;
      const r = eddy.coreRadius + 78 + Math.random() * 45;
      this.spawnFood("hyperMote", x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    return eddy;
  }

  private spawnSolarFlareNearArena(targetPlayer: boolean): void {
    const player = this.getPlayer();
    let cx = 0;
    let cy = 0;
    if (targetPlayer && player && player.alive) {
      const offsetAngle = Math.random() * TAU;
      const offsetDist = 110 + Math.random() * 260;
      cx = clamp(
        player.x + Math.cos(offsetAngle) * offsetDist,
        -ARENA_RADIUS * 0.75,
        ARENA_RADIUS * 0.75,
      );
      cy = clamp(
        player.y + Math.sin(offsetAngle) * offsetDist,
        -ARENA_RADIUS * 0.75,
        ARENA_RADIUS * 0.75,
      );
    } else {
      const p = randomInCircle(ARENA_RADIUS * 0.7);
      cx = p.x;
      cy = p.y;
    }

    const dir = Math.random() * TAU;
    const halfLen = 780 + this.intensity * 60;
    const flare: SolarFlare = {
      id: this.nextId++,
      x1: cx - Math.cos(dir) * halfLen,
      y1: cy - Math.sin(dir) * halfLen,
      x2: cx + Math.cos(dir) * halfLen,
      y2: cy + Math.sin(dir) * halfLen,
      halfWidth: 42,
      state: "telegraph",
      timer: 1.9,
      telegraphDuration: 1.9,
      activeDuration: 1.35,
      fadeDuration: 0.4,
      nearMissedPlayer: false,
      survivedByPlayer: false,
    };
    this.flares.push(flare);

    if (player && distSq(player.x, player.y, cx, cy) < 1100 * 1100) {
      this.pendingEvents.push({ type: "flareWarn" });
    }
  }

  public step(dt: number, input: ControlInput): void {
    if (this.phase === "paused" || this.phase === "gameover") {
      return;
    }

    const clampedDt = Math.min(0.05, dt);
    this.shakeAmount = Math.max(0, this.shakeAmount - clampedDt * 2.4);

    if (this.activeBanner) {
      this.activeBanner.timer -= clampedDt;
      if (this.activeBanner.timer <= 0) {
        this.activeBanner = null;
      }
    }

    // Decay near-miss cooldowns
    for (const [k, t] of this.nearMissCooldowns.entries()) {
      if (t - clampedDt <= 0) {
        this.nearMissCooldowns.delete(k);
      } else {
        this.nearMissCooldowns.set(k, t - clampedDt);
      }
    }

    if (this.phase === "playing") {
      this.runTime += clampedDt;
      const player = this.getPlayer();
      const playerLen = player ? player.length : 14;
      this.intensity = clamp(
        1 + Math.floor(this.runTime / 28 + Math.max(0, playerLen - 14) / 48),
        1,
        7,
      );
      this.peakIntensity = Math.max(this.peakIntensity, this.intensity);
    }

    // Step worms
    for (const worm of this.worms) {
      if (!worm.alive) continue;
      if (worm.isPlayer) {
        this.updatePlayerSteer(worm, clampedDt, input);
      } else {
        this.updateRivalAi(worm, clampedDt);
      }
      this.advanceWorm(worm, clampedDt);
    }

    // Step foods
    this.updateFoods(clampedDt);

    // Step hazards
    this.updateMines(clampedDt);
    this.updateFlares(clampedDt);
    this.updateEddies(clampedDt);

    // Interactions & collisions
    this.handleFoodConsumption();
    this.handleWormCollisions();

    // Clean up dead worms & schedule rival respawns
    const aliveWorms: WormEntity[] = [];
    for (const w of this.worms) {
      if (w.alive) {
        aliveWorms.push(w);
      } else if (!w.isPlayer) {
        this.rivalRespawnTimers.push(2.4 + Math.random() * 1.4);
      }
    }
    this.worms = aliveWorms;

    // Respawn rivals
    for (let i = this.rivalRespawnTimers.length - 1; i >= 0; i--) {
      this.rivalRespawnTimers[i] -= clampedDt;
      if (this.rivalRespawnTimers[i] <= 0) {
        this.rivalRespawnTimers.splice(i, 1);
        const player = this.getPlayer();
        const playerMass = player ? player.mass : 150;
        // Keep a healthy mix of smaller prey and challenging peers
        const roll = Math.random();
        const spawnMass =
          roll < 0.55
            ? clamp(playerMass * (0.45 + Math.random() * 0.35), 68, 340)
            : roll < 0.85
              ? clamp(playerMass * (0.95 + Math.random() * 0.35), 110, 640)
              : clamp(playerMass * (1.25 + Math.random() * 0.45), 240, 920);
        const pos = this.findSafeSpawn(700, ARENA_RADIUS * 0.78);
        const idx = Math.floor(Math.random() * RIVAL_ARCHETYPES.length);
        const rival = this.createRivalWorm(idx, pos.x, pos.y, spawnMass);
        rival.score = Math.floor(spawnMass * 0.65);
        this.worms.push(rival);
      }
    }

    // Maintain ecology populations
    this.maintainEcology(clampedDt);

    // Crown & events
    if (this.phase === "playing") {
      this.updateCrownOwner(clampedDt);
      this.updateCrownEvents(clampedDt);
      this.checkMilestones();
    } else {
      this.updateCrownOwner(0);
    }

    // Particles, shockwaves, callouts
    this.updateVisualFx(clampedDt);

    // Camera follow
    const player = this.getPlayer();
    if (player?.alive) {
      const lookAhead = player.boosting ? 56 : 26;
      const targetX = player.x + Math.cos(player.angle) * lookAhead;
      const targetY = player.y + Math.sin(player.angle) * lookAhead;
      const lerp = 1 - Math.exp(-8.5 * clampedDt);
      this.cameraX += (targetX - this.cameraX) * lerp;
      this.cameraY += (targetY - this.cameraY) * lerp;

      const targetZoom = clamp(
        1.06 - (player.headRadius - 14) * 0.022 - (player.boosting ? 0.055 : 0),
        0.58,
        1.05,
      );
      this.cameraZoom +=
        (targetZoom - this.cameraZoom) * (1 - Math.exp(-3.5 * clampedDt));
    } else if (this.phase === "title") {
      const t = performance.now() * 0.00018;
      this.cameraX = Math.cos(t) * 420;
      this.cameraY = Math.sin(t * 1.3) * 320;
      this.cameraZoom = 0.78;
    }
  }

  private updatePlayerSteer(
    worm: WormEntity,
    dt: number,
    input: ControlInput,
  ): void {
    if (input.turnAxis !== 0) {
      const turnRate = Math.max(2.7, 5.1 - Math.sqrt(worm.mass) * 0.042);
      worm.targetAngle = normalizeAngle(
        worm.angle + input.turnAxis * turnRate * dt,
      );
    } else if (input.hasDirectionalInput) {
      worm.targetAngle = input.steerAngle;
    }

    if (input.boosting) {
      if (
        !worm.boosting &&
        worm.boostEnergy >= MIN_BOOST_TO_START &&
        worm.boostCooldown <= 0
      ) {
        worm.boosting = true;
        this.pendingEvents.push({ type: "boostStart" });
      }
    } else {
      worm.boosting = false;
    }
  }

  private updateRivalAi(worm: WormEntity, dt: number): void {
    worm.aiRetargetTimer -= dt;
    worm.aiFleeTimer = Math.max(0, worm.aiFleeTimer - dt);

    const distFromCenter = Math.hypot(worm.x, worm.y);
    // Strong boundary avoidance
    if (distFromCenter > ARENA_RADIUS - 320) {
      const toCenter = Math.atan2(-worm.y, -worm.x);
      worm.targetAngle = toCenter;
      worm.boosting =
        distFromCenter > ARENA_RADIUS - 160 && worm.boostEnergy > 35;
      return;
    }

    // Immediate hazard avoidance
    let avoidX = 0;
    let avoidY = 0;
    let urgentDanger = false;

    for (const m of this.mines) {
      const dSq = distSq(worm.x, worm.y, m.x, m.y);
      const safeR = m.armTimer >= 0 ? m.blastRadius + 85 : m.triggerRadius + 55;
      if (dSq < safeR * safeR && dSq > 1) {
        const d = Math.sqrt(dSq);
        const weight = ((safeR - d) / safeR) * 2.5;
        avoidX += ((worm.x - m.x) / d) * weight;
        avoidY += ((worm.y - m.y) / d) * weight;
        urgentDanger = true;
      }
    }

    for (const e of this.eddies) {
      const dSq = distSq(worm.x, worm.y, e.x, e.y);
      const safeR = e.coreRadius + 115;
      if (dSq < safeR * safeR && dSq > 1) {
        const d = Math.sqrt(dSq);
        const weight = ((safeR - d) / safeR) * 2.8;
        avoidX += ((worm.x - e.x) / d) * weight;
        avoidY += ((worm.y - e.y) / d) * weight;
        urgentDanger = true;
      }
    }

    for (const f of this.flares) {
      if (f.state === "fading") continue;
      const dSq = pointToSegmentDistSq(worm.x, worm.y, f.x1, f.y1, f.x2, f.y2);
      const safeR = f.halfWidth + 75;
      if (dSq < safeR * safeR) {
        const fx = f.x2 - f.x1;
        const fy = f.y2 - f.y1;
        const fLen = Math.hypot(fx, fy) || 1;
        const nx = -fy / fLen;
        const ny = fx / fLen;
        const side = (worm.x - f.x1) * nx + (worm.y - f.y1) * ny >= 0 ? 1 : -1;
        avoidX += nx * side * 2.4;
        avoidY += ny * side * 2.4;
        urgentDanger = true;
      }
    }

    // Avoid larger rival worms
    for (const other of this.worms) {
      if (other.id === worm.id || !other.alive) continue;
      if (other.length < worm.length) continue;
      const checkStep = Math.max(1, Math.floor(other.segments.length / 12));
      for (let i = 0; i < other.segments.length; i += checkStep) {
        const seg = other.segments[i];
        const dSq = distSq(worm.x, worm.y, seg.x, seg.y);
        const safeR = seg.radius + worm.headRadius + 135;
        if (dSq < safeR * safeR && dSq > 1) {
          const d = Math.sqrt(dSq);
          const w = ((safeR - d) / safeR) * 2.6;
          avoidX += ((worm.x - seg.x) / d) * w;
          avoidY += ((worm.y - seg.y) / d) * w;
          urgentDanger = true;
        }
      }
    }

    if (urgentDanger && (avoidX !== 0 || avoidY !== 0)) {
      worm.targetAngle = Math.atan2(avoidY, avoidX);
      worm.boosting = worm.boostEnergy > 45 && worm.aiFleeTimer > 0;
      return;
    }

    if (worm.aiRetargetTimer <= 0) {
      worm.aiRetargetTimer = 0.25 + Math.random() * 0.25;

      // Hunt smaller worms or Crown leader if aggressive
      let bestTargetAngle: number | null = null;
      let shouldBoost = false;

      if (
        worm.aiFleeTimer <= 0 &&
        (worm.aiPersonality === "hunter" || this.crownEventActive)
      ) {
        let bestPreyDistSq = 360 * 360;
        for (const other of this.worms) {
          if (other.id === worm.id || !other.alive) continue;
          const isCrownTarget =
            this.crownEventActive && other.id === this.crownOwnerId;
          if (other.length >= worm.length && !isCrownTarget) continue;
          if (other.isPlayer && other.length < 22 && !isCrownTarget) continue;
          const targetSeg =
            other.segments[Math.min(4, other.segments.length - 1)] ?? other;
          const dSq = distSq(worm.x, worm.y, targetSeg.x, targetSeg.y);
          if (dSq < bestPreyDistSq) {
            bestPreyDistSq = dSq;
            bestTargetAngle = Math.atan2(
              targetSeg.y - worm.y,
              targetSeg.x - worm.x,
            );
            shouldBoost = dSq < 230 * 230 && worm.boostEnergy > 58;
          }
        }
      }

      // Otherwise seek best nearby food
      if (bestTargetAngle === null) {
        let bestScore = -1;
        for (const f of this.foods) {
          if (f.minLengthToSwallow > worm.length) continue;
          const dSq = distSq(worm.x, worm.y, f.x, f.y);
          if (dSq > 520 * 520) continue;
          const val = (f.massValue * 4 + f.scoreValue) / (Math.sqrt(dSq) + 40);
          if (val > bestScore) {
            bestScore = val;
            bestTargetAngle = Math.atan2(f.y - worm.y, f.x - worm.x);
            shouldBoost =
              f.kind === "bounty" && dSq < 240 * 240 && worm.boostEnergy > 55;
          }
        }
      }

      if (bestTargetAngle !== null) {
        worm.targetAngle = bestTargetAngle;
        worm.boosting = shouldBoost;
      } else {
        worm.aiWanderAngle += (Math.random() - 0.5) * 1.1;
        worm.targetAngle = worm.aiWanderAngle;
        worm.boosting = false;
      }
    }
  }

  private advanceWorm(worm: WormEntity, dt: number): void {
    worm.spawnShield = Math.max(0, worm.spawnShield - dt);
    worm.severInvuln = Math.max(0, worm.severInvuln - dt);
    worm.boostCooldown = Math.max(0, worm.boostCooldown - dt);
    worm.mouthOpen = Math.max(0, worm.mouthOpen - dt * 3.5);

    if (worm.boosting) {
      worm.boostEnergy = Math.max(
        0,
        worm.boostEnergy - BOOST_DRAIN_PER_SEC * dt,
      );
      if (worm.boostEnergy <= 0) {
        worm.boosting = false;
        worm.boostCooldown = 0.65;
      }
    } else {
      worm.boostEnergy = Math.min(
        worm.maxBoost,
        worm.boostEnergy + BOOST_REGEN_PER_SEC * dt,
      );
    }

    // Smooth angular turning
    const turnRate = Math.max(2.65, 5.15 - Math.sqrt(worm.mass) * 0.042);
    const diff = angleDiff(worm.angle, worm.targetAngle);
    const maxStep = turnRate * dt;
    if (Math.abs(diff) <= maxStep) {
      worm.angle = worm.targetAngle;
    } else {
      worm.angle = normalizeAngle(worm.angle + Math.sign(diff) * maxStep);
    }

    const sizeSpeedPenalty = Math.min(
      42,
      Math.max(0, (worm.length - 16) * 0.22),
    );
    const targetSpeed =
      (worm.boosting ? BOOST_SPEED : BASE_SPEED) - sizeSpeedPenalty * 0.5;
    worm.speed += (targetSpeed - worm.speed) * (1 - Math.exp(-10 * dt));

    worm.x += Math.cos(worm.angle) * worm.speed * dt;
    worm.y += Math.sin(worm.angle) * worm.speed * dt;

    // Emit boost slipstream particles
    if (worm.boosting && Math.random() < 0.65) {
      const tail = worm.segments[worm.segments.length - 1] ?? worm;
      this.spawnParticle({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 10,
        vx: -Math.cos(worm.angle) * 55 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(worm.angle) * 55 + (Math.random() - 0.5) * 30,
        size: 3.5 + Math.random() * 2.5,
        color: worm.accentColor,
        alpha: 0.85,
        maxLife: 0.36,
        additive: true,
      });
    }

    // Update trail
    const first = worm.trail[0];
    const d = Math.hypot(worm.x - first.x, worm.y - first.y);
    if (d >= TRAIL_STEP_PX) {
      const steps = Math.min(12, Math.floor(d / TRAIL_STEP_PX));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        worm.trail.unshift({
          x: first.x + (worm.x - first.x) * t,
          y: first.y + (worm.y - first.y) * t,
        });
      }
    }

    worm.length = massToLength(worm.mass);
    worm.headRadius = massToHeadRadius(worm.mass);
    this.rebuildSegments(worm);

    // Arena boundary collision check
    const distFromCenter = Math.hypot(worm.x, worm.y);
    if (distFromCenter + worm.headRadius * 0.7 >= ARENA_RADIUS) {
      if (worm.spawnShield > 0) {
        // Gently push back inward during initial spawn shield
        const inward = Math.atan2(-worm.y, -worm.x);
        worm.x =
          Math.cos(inward + Math.PI) * (ARENA_RADIUS - worm.headRadius - 12);
        worm.y =
          Math.sin(inward + Math.PI) * (ARENA_RADIUS - worm.headRadius - 12);
        worm.angle = inward;
        worm.targetAngle = inward;
      } else {
        this.killWorm(worm, "Vaporized by the Arena Plasma Boundary");
      }
    }
  }

  private rebuildSegments(worm: WormEntity): void {
    const segCount = Math.min(MAX_RENDERED_SEGMENTS, worm.length);
    const totalLength = worm.length * worm.headRadius * 1.15;
    const spacing = totalLength / Math.max(1, segCount);

    const segments = worm.segments;
    segments.length = 0;

    let trailIdx = 0;
    let accumDist = 0;
    let prevPt = { x: worm.x, y: worm.y };

    segments.push({
      x: worm.x,
      y: worm.y,
      angle: worm.angle,
      radius: worm.headRadius,
    });

    for (let s = 1; s < segCount; s++) {
      const targetDist = s * spacing;
      while (trailIdx < worm.trail.length - 1) {
        const nextPt = worm.trail[trailIdx + 1];
        const segLen = Math.hypot(nextPt.x - prevPt.x, nextPt.y - prevPt.y);
        if (accumDist + segLen >= targetDist) {
          const remain = targetDist - accumDist;
          const t = segLen > 0.0001 ? remain / segLen : 0;
          const sx = prevPt.x + (nextPt.x - prevPt.x) * t;
          const sy = prevPt.y + (nextPt.y - prevPt.y) * t;
          const ang = Math.atan2(prevPt.y - nextPt.y, prevPt.x - nextPt.x);
          const tailRatio = segCount - s;
          const taper =
            tailRatio === 1
              ? 0.54
              : tailRatio === 2
                ? 0.72
                : tailRatio === 3
                  ? 0.86
                  : 1;
          segments.push({
            x: sx,
            y: sy,
            angle: ang,
            radius: worm.headRadius * 0.92 * taper,
          });
          break;
        }
        accumDist += segLen;
        trailIdx++;
        prevPt = worm.trail[trailIdx];
      }
      if (segments.length <= s) {
        const last = worm.trail[worm.trail.length - 1];
        segments.push({
          x: last.x,
          y: last.y,
          angle: worm.angle,
          radius: worm.headRadius * 0.6,
        });
      }
    }

    // Trim unused trail tail
    const keepTrail = Math.min(worm.trail.length, trailIdx + 18);
    if (worm.trail.length > keepTrail) {
      worm.trail.length = keepTrail;
    }
  }

  private updateFoods(dt: number): void {
    const aliveFoods: FoodItem[] = [];
    for (const f of this.foods) {
      f.rotation += f.rotSpeed * dt;
      f.pulsePhase += dt * 4;
      f.chipCooldown = Math.max(0, f.chipCooldown - dt);

      if (f.ttl > 0) {
        f.ttl -= dt;
        if (f.ttl <= 0) continue;
      }

      if (f.vx !== 0 || f.vy !== 0) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        // Bounce softly inside arena boundary
        const dist = Math.hypot(f.x, f.y);
        if (dist + f.radius > ARENA_RADIUS - 40) {
          const nx = f.x / dist;
          const ny = f.y / dist;
          const dot = f.vx * nx + f.vy * ny;
          if (dot > 0) {
            f.vx -= 2 * dot * nx;
            f.vy -= 2 * dot * ny;
          }
          f.x = nx * (ARENA_RADIUS - 40 - f.radius);
          f.y = ny * (ARENA_RADIUS - 40 - f.radius);
        }

        if (f.kind === "comet" && Math.random() < 0.5) {
          this.spawnParticle({
            x: f.x,
            y: f.y,
            vx: -f.vx * 0.15 + (Math.random() - 0.5) * 20,
            vy: -f.vy * 0.15 + (Math.random() - 0.5) * 20,
            size: 3 + Math.random() * 2.5,
            color: f.accentColor,
            alpha: 0.75,
            maxLife: 0.35,
            additive: true,
          });
        }
      }

      aliveFoods.push(f);
    }
    this.foods = aliveFoods;
  }

  private updateMines(dt: number): void {
    const player = this.getPlayer();
    const aliveMines: HazardMine[] = [];

    for (const m of this.mines) {
      m.pulsePhase += dt * 4.5;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      const distCenter = Math.hypot(m.x, m.y);
      if (distCenter > ARENA_RADIUS - 140) {
        const nx = m.x / distCenter;
        const ny = m.y / distCenter;
        const dot = m.vx * nx + m.vy * ny;
        if (dot > 0) {
          m.vx -= 2 * dot * nx;
          m.vy -= 2 * dot * ny;
        }
      }

      if (m.detonatedTimer > 0) {
        m.detonatedTimer -= dt;
        if (m.detonatedTimer > 0) aliveMines.push(m);
        continue;
      }

      // Check proximity trigger and direct core touch
      let triggerArm = false;
      for (const w of this.worms) {
        if (!w.alive) continue;
        const d = Math.hypot(w.x - m.x, w.y - m.y);
        if (d < m.coreRadius + w.headRadius * 0.75) {
          // Immediate detonation!
          this.detonateMine(m);
          break;
        }
        if (d < m.triggerRadius + w.headRadius) {
          triggerArm = true;
          if (w.isPlayer) {
            m.playerTriggered = true;
            if (m.armTimer < 0) {
              this.pendingEvents.push({ type: "mineWarn" });
            }
          }
        }
      }

      if (m.detonatedTimer > 0) {
        aliveMines.push(m);
        continue;
      }

      if (triggerArm && m.armTimer < 0) {
        m.armTimer = m.armDuration;
      }

      if (m.armTimer >= 0) {
        m.armTimer -= dt;
        if (m.armTimer <= 0) {
          this.detonateMine(m);
          if (player?.alive && !m.survivedByPlayer && m.playerTriggered) {
            const dPlayer = Math.hypot(player.x - m.x, player.y - m.y);
            if (dPlayer > m.blastRadius) {
              m.survivedByPlayer = true;
              this.hazardsSurvived++;
              if (dPlayer < m.blastRadius + 260) {
                this.awardNearMiss(player, `mine-${m.id}`, m.x, m.y);
              }
            }
          }
        }
      }

      aliveMines.push(m);
    }

    this.mines = aliveMines;
  }

  private detonateMine(mine: HazardMine): void {
    mine.detonatedTimer = 0.25;
    mine.armTimer = -1;
    this.shockwaves.push({
      id: this.nextId++,
      x: mine.x,
      y: mine.y,
      startRadius: mine.coreRadius,
      endRadius: mine.blastRadius * 1.25,
      color: 0xff4d6d,
      life: 0,
      maxLife: 0.42,
    });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + Math.random() * 0.2;
      const sp = 120 + Math.random() * 190;
      this.spawnParticle({
        x: mine.x,
        y: mine.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 4 + Math.random() * 3,
        color: i % 2 === 0 ? 0xff4d6d : 0xffbe0b,
        alpha: 1,
        maxLife: 0.45,
        additive: true,
      });
    }

    const player = this.getPlayer();
    if (player && distSq(player.x, player.y, mine.x, mine.y) < 950 * 950) {
      this.pendingEvents.push({ type: "mineBlast" });
      this.addShake(0.45);
    }

    for (const w of this.worms) {
      if (!w.alive || w.spawnShield > 0) continue;
      const d = Math.hypot(w.x - mine.x, w.y - mine.y);
      if (d < mine.blastRadius + w.headRadius * 0.55) {
        this.killWorm(w, "Detonated by a Void Mine");
      }
    }
  }

  private updateFlares(dt: number): void {
    if (this.phase === "playing") {
      this.nextFlareIn -= dt;
      if (this.nextFlareIn <= 0) {
        const count = this.intensity >= 3 ? (Math.random() < 0.45 ? 2 : 1) : 1;
        for (let i = 0; i < count; i++) {
          this.spawnSolarFlareNearArena(i === 0);
        }
        this.nextFlareIn = Math.max(4.2, 10.5 - this.intensity * 0.9);
      }
    }

    const player = this.getPlayer();
    const aliveFlares: SolarFlare[] = [];

    for (const f of this.flares) {
      f.timer -= dt;
      if (f.state === "telegraph" && f.timer <= 0) {
        f.state = "active";
        f.timer = f.activeDuration;
        if (
          player &&
          pointToSegmentDistSq(player.x, player.y, f.x1, f.y1, f.x2, f.y2) <
            950 * 950
        ) {
          this.pendingEvents.push({ type: "flareBlast" });
          this.addShake(0.32);
        }
      } else if (f.state === "active") {
        for (const w of this.worms) {
          if (!w.alive || w.spawnShield > 0) continue;
          const dSq = pointToSegmentDistSq(w.x, w.y, f.x1, f.y1, f.x2, f.y2);
          const hitR = f.halfWidth + w.headRadius * 0.58;
          if (dSq < hitR * hitR) {
            this.killWorm(w, "Incinerated by a Solar Flare");
          } else if (
            w.isPlayer &&
            !f.nearMissedPlayer &&
            dSq < (hitR + 48) * (hitR + 48)
          ) {
            f.nearMissedPlayer = true;
            this.awardNearMiss(w, `flare-${f.id}`, w.x, w.y);
          }
        }
        if (f.timer <= 0) {
          f.state = "fading";
          f.timer = f.fadeDuration;
          if (player?.alive && !f.survivedByPlayer) {
            const dSq = pointToSegmentDistSq(
              player.x,
              player.y,
              f.x1,
              f.y1,
              f.x2,
              f.y2,
            );
            if (dSq < 380 * 380) {
              f.survivedByPlayer = true;
              this.hazardsSurvived++;
            }
          }
        }
      } else if (f.state === "fading" && f.timer <= 0) {
        continue;
      }
      aliveFlares.push(f);
    }

    this.flares = aliveFlares;
  }

  private updateEddies(dt: number): void {
    const aliveEddies: BlackHoleEddy[] = [];

    for (const e of this.eddies) {
      e.life += dt;
      e.rotation += dt * 1.9;
      if (e.life >= e.maxLife) continue;

      // Gently swirl nearby motes toward accretion ring
      for (const f of this.foods) {
        if (f.kind !== "mote" && f.kind !== "hyperMote") continue;
        const dx = e.x - f.x;
        const dy = e.y - f.y;
        const d = Math.hypot(dx, dy);
        if (d > e.coreRadius + 15 && d < e.pullRadius) {
          const pull = ((e.pullRadius - d) / e.pullRadius) * 42 * dt;
          f.x += (dx / d) * pull - (dy / d) * pull * 0.65;
          f.y += (dy / d) * pull + (dx / d) * pull * 0.65;
        }
      }

      for (const w of this.worms) {
        if (!w.alive) continue;
        const dx = e.x - w.x;
        const dy = e.y - w.y;
        const d = Math.hypot(dx, dy);

        if (d < e.coreRadius + w.headRadius * 0.55) {
          if (w.spawnShield <= 0) {
            this.killWorm(w, "Swallowed by a Black-Hole Eddy");
          }
          continue;
        }

        if (d < e.pullRadius) {
          if (w.isPlayer) {
            e.playerWasInside = true;
            if (!e.nearMissedPlayer && d < e.coreRadius + w.headRadius + 46) {
              e.nearMissedPlayer = true;
              this.awardNearMiss(w, `eddy-${e.id}`, w.x, w.y);
            }
          }
          const t = (e.pullRadius - d) / e.pullRadius;
          const radialPull = e.pullStrength * t * t * dt;
          const swirlPull = e.pullStrength * 0.55 * t * dt;
          w.x += (dx / d) * radialPull - (dy / d) * swirlPull;
          w.y += (dy / d) * radialPull + (dx / d) * swirlPull;
        } else if (w.isPlayer && e.playerWasInside && !e.survivedByPlayer) {
          e.survivedByPlayer = true;
          this.hazardsSurvived++;
        }
      }

      aliveEddies.push(e);
    }

    this.eddies = aliveEddies;
  }

  private handleFoodConsumption(): void {
    const remaining: FoodItem[] = [];

    for (const f of this.foods) {
      let consumed = false;

      for (const w of this.worms) {
        if (!w.alive) continue;
        const dSq = distSq(w.x, w.y, f.x, f.y);
        const pullRadius = w.headRadius + f.radius + (w.boosting ? 24 : 14);
        const eatRadius = w.headRadius + f.radius + 4;

        // Subtle magnetic pull right into mouth
        if (
          dSq < (pullRadius + 38) * (pullRadius + 38) &&
          f.minLengthToSwallow <= w.length
        ) {
          const d = Math.sqrt(dSq) || 1;
          if (d < pullRadius + 24) {
            w.mouthOpen = Math.max(w.mouthOpen, 0.8);
          }
          const suction = 230 / (d + 35);
          f.x += ((w.x - f.x) / d) * suction * 0.65;
          f.y += ((w.y - f.y) / d) * suction * 0.65;
        }

        if (dSq <= eatRadius * eatRadius) {
          if (w.length >= f.minLengthToSwallow) {
            this.consumeFood(w, f);
            consumed = true;
            break;
          }
          // Too small to swallow whole: boosting chips moons & crystal asteroids!
          if (w.boosting && f.chipCooldown <= 0) {
            f.chipCooldown = 0.28;
            f.hp -= 1;
            const mult = w.isPlayer && this.crownOwnerId === w.id ? 2 : 1;
            w.mass += 12;
            w.score += 45 * mult;
            w.boostEnergy = Math.min(w.maxBoost, w.boostEnergy + 10);
            if (w.isPlayer) {
              this.pendingEvents.push({ type: "moonChip" });
              this.addCallout(
                f.x,
                f.y - 16,
                `+${45 * mult} CHIP!`,
                "#fde68a",
                1.05,
              );
              this.addShake(0.18);
            }
            // Spawn shards
            const shardCount = f.hp <= 0 ? 5 : 2;
            for (let s = 0; s < shardCount; s++) {
              const a = Math.random() * TAU;
              this.spawnFood(
                "hyperMote",
                f.x + Math.cos(a) * (f.radius + 14),
                f.y + Math.sin(a) * (f.radius + 14),
                Math.cos(a) * 95,
                Math.sin(a) * 95,
              );
            }
            this.burstParticles(f.x, f.y, f.accentColor, 8);
            if (f.hp <= 0) {
              consumed = true;
              break;
            }
          } else if (f.chipCooldown <= 0) {
            // Smooth deflection around unswallowable celestial body
            const d = Math.sqrt(dSq) || 1;
            const nx = (w.x - f.x) / d;
            const ny = (w.y - f.y) / d;
            w.x = f.x + nx * (eatRadius + 2);
            w.y = f.y + ny * (eatRadius + 2);
          }
        }
      }

      if (!consumed) {
        remaining.push(f);
      }
    }

    this.foods = remaining;
  }

  private consumeFood(worm: WormEntity, food: FoodItem): void {
    const mult = this.crownOwnerId === worm.id ? 2 : 1;
    const pts = food.scoreValue * mult;
    worm.mass += food.massValue;
    worm.score += pts;
    worm.boostEnergy = Math.min(
      worm.maxBoost,
      worm.boostEnergy + food.boostValue,
    );
    worm.mouthOpen = 1;

    this.burstParticles(
      food.x,
      food.y,
      food.color,
      food.kind === "moon" ? 22 : food.kind === "mote" ? 5 : 11,
    );

    if (worm.isPlayer) {
      if (food.kind === "comet") {
        this.pendingEvents.push({ type: "comet" });
        this.addCallout(food.x, food.y - 18, `+${pts} COMET!`, "#67e8f9", 1.15);
      } else if (food.kind === "moon") {
        this.pendingEvents.push({ type: "crunch" });
        this.addCallout(
          food.x,
          food.y - 22,
          `+${pts} MOON DEVOURED!`,
          "#fde047",
          1.35,
        );
        this.addShake(0.35);
      } else if (
        food.kind === "asteroidSmall" ||
        food.kind === "asteroidLarge"
      ) {
        this.pendingEvents.push({ type: "crunch" });
        this.addCallout(food.x, food.y - 18, `+${pts}`, "#c4b5fd", 1.1);
      } else if (food.kind === "hyperMote" || food.kind === "bounty") {
        this.pendingEvents.push({ type: "eat", intensity: 2 });
        this.addCallout(food.x, food.y - 14, `+${pts}`, "#fde047", 0.95);
      } else {
        this.pendingEvents.push({ type: "eat", intensity: 1 });
      }
    }
  }

  private handleWormCollisions(): void {
    for (let i = 0; i < this.worms.length; i++) {
      const attacker = this.worms[i];
      if (!attacker.alive) continue;

      for (let j = 0; j < this.worms.length; j++) {
        if (i === j) continue;
        const target = this.worms[j];
        if (!target.alive) continue;

        // Quick bounding reject
        const maxReach =
          target.length * target.headRadius * 1.2 + attacker.headRadius + 90;
        if (
          distSq(attacker.x, attacker.y, target.x, target.y) >
          maxReach * maxReach
        ) {
          continue;
        }

        // Check head-to-head first
        const headDistSq = distSq(attacker.x, attacker.y, target.x, target.y);
        const headHitR = attacker.headRadius * 0.85 + target.headRadius * 0.85;
        if (headDistSq < headHitR * headHitR) {
          if (attacker.length > target.length + 1 && target.spawnShield <= 0) {
            this.devourRival(attacker, target);
            continue;
          }
          if (
            target.length > attacker.length + 1 &&
            attacker.spawnShield <= 0
          ) {
            this.devourRival(target, attacker);
            break;
          }
          // Equal-size playful bounce
          const d = Math.sqrt(headDistSq) || 1;
          const push = (headHitR - d) * 0.55;
          const nx = (attacker.x - target.x) / d;
          const ny = (attacker.y - target.y) / d;
          attacker.x += nx * push;
          attacker.y += ny * push;
          target.x -= nx * push;
          target.y -= ny * push;
          continue;
        }

        // Check attacker head against target body segments
        for (let s = 1; s < target.segments.length; s++) {
          const seg = target.segments[s];
          const dSq = distSq(attacker.x, attacker.y, seg.x, seg.y);
          const hitR = attacker.headRadius * 0.82 + seg.radius * 0.82;

          if (dSq < hitR * hitR) {
            if (attacker.length > target.length) {
              if (target.spawnShield <= 0 && target.severInvuln <= 0) {
                this.severWormAt(attacker, target, s);
              }
            } else if (attacker.spawnShield <= 0) {
              this.killWorm(attacker, `Collided with ${target.name}`);
            }
            break;
          }

          // Near-miss reward when player skims a dangerous larger rival!
          if (
            attacker.isPlayer &&
            target.length >= attacker.length &&
            dSq < (hitR + 34) * (hitR + 34)
          ) {
            this.awardNearMiss(
              attacker,
              `rival-${target.id}`,
              attacker.x,
              attacker.y,
            );
          }
        }

        if (!attacker.alive) break;
      }
    }
  }

  private severWormAt(
    attacker: WormEntity,
    victim: WormEntity,
    segIndex: number,
  ): void {
    const isFullKill = segIndex <= 2 || victim.segments.length <= 9;
    const wasCrownOwner = this.crownOwnerId === victim.id;
    const mult = this.crownOwnerId === attacker.id ? 2 : 1;

    if (isFullKill) {
      this.devourRival(attacker, victim);
      return;
    }

    // Drop bounty orbs from severed tail segments
    const droppedSegs = victim.segments.slice(segIndex);
    const step = Math.max(1, Math.floor(droppedSegs.length / 12));
    for (let k = 0; k < droppedSegs.length; k += step) {
      const seg = droppedSegs[k];
      this.spawnFood(
        "bounty",
        seg.x + (Math.random() - 0.5) * 14,
        seg.y + (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 45,
        (Math.random() - 0.5) * 45,
      );
    }

    const keepFraction = clamp(
      segIndex / Math.max(1, victim.segments.length),
      0.3,
      0.78,
    );
    victim.mass = Math.max(
      48,
      Math.min(victim.mass - 18, victim.mass * keepFraction),
    );
    victim.severInvuln = victim.isPlayer ? 1.4 : 0.85;
    victim.aiFleeTimer = 1.8;
    victim.length = massToLength(victim.mass);
    victim.headRadius = massToHeadRadius(victim.mass);
    this.rebuildSegments(victim);

    const bonus = (wasCrownOwner ? 360 : 180) * mult;
    attacker.bountyCaptures += 1;
    attacker.score += bonus;
    attacker.boostEnergy = Math.min(
      attacker.maxBoost,
      attacker.boostEnergy + 30,
    );

    const cutPos = droppedSegs[0] ?? victim;
    this.burstParticles(cutPos.x, cutPos.y, victim.primaryColor, 20);
    this.shockwaves.push({
      id: this.nextId++,
      x: cutPos.x,
      y: cutPos.y,
      startRadius: 12,
      endRadius: 96,
      color: 0xfde047,
      life: 0,
      maxLife: 0.36,
    });

    if (attacker.isPlayer) {
      this.pendingEvents.push({ type: "sever" });
      this.addShake(0.42);
      this.addCallout(
        cutPos.x,
        cutPos.y - 20,
        `SEVERED! +${bonus}`,
        "#fde047",
        1.3,
      );
      if (wasCrownOwner) {
        this.stealCrownFor(attacker);
      }
    } else if (victim.isPlayer) {
      this.pendingEvents.push({ type: "crunch" });
      this.addShake(0.48);
      this.addCallout(
        cutPos.x,
        cutPos.y - 20,
        "TAIL SEVERED!",
        "#fb7185",
        1.25,
      );
    }
  }

  private devourRival(attacker: WormEntity, victim: WormEntity): void {
    const wasCrownOwner = this.crownOwnerId === victim.id;
    const mult = this.crownOwnerId === attacker.id ? 2 : 1;
    const bonus = (wasCrownOwner ? 500 : 280) * mult;

    attacker.bountyCaptures += 1;
    attacker.score += bonus;
    attacker.mass += Math.min(75, victim.mass * 0.22);
    attacker.boostEnergy = Math.min(
      attacker.maxBoost,
      attacker.boostEnergy + 45,
    );

    this.killWorm(victim, `Devoured by ${attacker.name}`, true);

    if (attacker.isPlayer) {
      this.pendingEvents.push({ type: "sever" });
      this.addShake(0.55);
      this.addCallout(
        victim.x,
        victim.y - 24,
        `BOUNTY CAPTURE! +${bonus}`,
        "#fb7185",
        1.4,
      );
      if (wasCrownOwner) {
        this.stealCrownFor(attacker);
      }
    }
  }

  private stealCrownFor(winner: WormEntity): void {
    winner.score += 350;
    this.crownOwnerId = winner.id;
    this.shockwaves.push({
      id: this.nextId++,
      x: winner.x,
      y: winner.y,
      startRadius: 20,
      endRadius: 190,
      color: 0xfacc15,
      life: 0,
      maxLife: 0.55,
    });
    if (winner.isPlayer) {
      this.pendingEvents.push({ type: "crownSteal" });
      this.setBanner(
        "CROWN STOLEN! +350",
        "2× Score Multiplier active — defend the Cosmic Crown!",
        "gold",
        3.2,
      );
    }
  }

  private killWorm(
    worm: WormEntity,
    cause: string,
    dropRichBounty = false,
  ): void {
    if (!worm.alive) return;
    worm.alive = false;

    const dropStep = Math.max(
      1,
      Math.floor(worm.segments.length / (dropRichBounty ? 16 : 10)),
    );
    for (let i = 0; i < worm.segments.length; i += dropStep) {
      const seg = worm.segments[i];
      this.spawnFood(
        "bounty",
        seg.x + (Math.random() - 0.5) * 18,
        seg.y + (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 55,
        (Math.random() - 0.5) * 55,
      );
    }

    this.burstParticles(worm.x, worm.y, worm.primaryColor, 26);
    this.shockwaves.push({
      id: this.nextId++,
      x: worm.x,
      y: worm.y,
      startRadius: 14,
      endRadius: 120,
      color: worm.glowColor,
      life: 0,
      maxLife: 0.45,
    });

    if (worm.isPlayer) {
      this.phase = "gameover";
      this.pendingEvents.push({ type: "death" });
      this.addShake(0.95);

      const isNewBestScore = worm.score > this.bestScore;
      const isNewBestLength = worm.length > this.bestLength;
      if (isNewBestScore) this.bestScore = worm.score;
      if (isNewBestLength) this.bestLength = worm.length;

      this.runSummary = {
        score: worm.score,
        bestScore: this.bestScore,
        isNewBestScore,
        length: worm.length,
        bestLength: this.bestLength,
        isNewBestLength,
        mass: Math.round(worm.mass),
        bountyCaptures: worm.bountyCaptures,
        crownTime: Math.round(worm.crownTime * 10) / 10,
        hazardsSurvived: this.hazardsSurvived,
        duration: Math.round(this.runTime * 10) / 10,
        peakIntensity: this.peakIntensity,
        causeOfDeath: cause,
        timestamp: Date.now(),
      };
    }
  }

  private awardNearMiss(
    player: WormEntity,
    key: string,
    x: number,
    y: number,
  ): void {
    if (this.nearMissCooldowns.has(key)) return;
    this.nearMissCooldowns.set(key, 1.85);
    const mult = this.crownOwnerId === player.id ? 2 : 1;
    const bonus = 60 * mult;
    player.score += bonus;
    player.boostEnergy = Math.min(player.maxBoost, player.boostEnergy + 12);
    this.pendingEvents.push({ type: "nearMiss" });
    this.addCallout(x, y - 24, `NEAR MISS! +${bonus}`, "#38bdf8", 1.15);
    this.burstParticles(x, y, 0x38bdf8, 8);
  }

  private maintainEcology(dt: number): void {
    let motes = 0;
    let hyperMotes = 0;
    let comets = 0;
    let smallAst = 0;
    let largeAst = 0;
    let moons = 0;

    for (const f of this.foods) {
      if (f.kind === "mote") motes++;
      else if (f.kind === "hyperMote") hyperMotes++;
      else if (f.kind === "comet") comets++;
      else if (f.kind === "asteroidSmall") smallAst++;
      else if (f.kind === "asteroidLarge") largeAst++;
      else if (f.kind === "moon") moons++;
    }

    while (motes < 235) {
      const p = randomInCircle(ARENA_RADIUS - 100);
      this.spawnFood("mote", p.x, p.y);
      motes++;
    }
    if (hyperMotes < 18 && Math.random() < 1.8 * dt) {
      this.spawnRiskRewardArc();
    }
    while (comets < 7 + Math.floor(this.intensity * 0.5)) {
      const p = randomInCircle(ARENA_RADIUS - 220);
      this.spawnFood("comet", p.x, p.y);
      comets++;
    }
    while (smallAst < 15) {
      const p = randomInCircle(ARENA_RADIUS - 180);
      this.spawnFood("asteroidSmall", p.x, p.y);
      smallAst++;
    }
    while (largeAst < 7) {
      const p = randomInCircle(ARENA_RADIUS - 240);
      this.spawnFood("asteroidLarge", p.x, p.y);
      largeAst++;
    }
    while (moons < 3) {
      const p = this.findSafeSpawn(320, ARENA_RADIUS - 300);
      this.spawnFood("moon", p.x, p.y);
      moons++;
    }

    const desiredMines = 6 + this.intensity * 2;
    while (this.mines.length < desiredMines) {
      const p = this.findSafeSpawn(380, ARENA_RADIUS - 200);
      this.spawnMine(p.x, p.y);
    }

    const desiredEddies = 2 + Math.floor(this.intensity / 2);
    while (this.eddies.length < desiredEddies) {
      const p = this.findSafeSpawn(420, ARENA_RADIUS - 340);
      this.spawnEddy(p.x, p.y);
    }
  }

  private updateCrownOwner(dt: number): void {
    let leader: WormEntity | null = null;
    for (const w of this.worms) {
      if (!w.alive) continue;
      if (!leader || w.score > leader.score) {
        leader = w;
      }
    }
    if (!leader || leader.score < 120) {
      this.crownOwnerId = null;
      return;
    }

    const prevOwner = this.crownOwnerId;
    this.crownOwnerId = leader.id;

    if (
      prevOwner !== null &&
      prevOwner !== leader.id &&
      leader.isPlayer &&
      this.phase === "playing"
    ) {
      this.stealCrownFor(leader);
    }

    if (this.phase === "playing" && leader.isPlayer) {
      leader.crownTime += dt;
    }
  }

  private updateCrownEvents(dt: number): void {
    if (this.crownEventActive) {
      this.crownEventTimer -= dt;
      // Crowned leader drops occasional gleaming crown motes during surge!
      const owner = this.worms.find(
        (w) => w.id === this.crownOwnerId && w.alive,
      );
      if (owner && Math.random() < 2.2 * dt) {
        const tail = owner.segments[owner.segments.length - 1] ?? owner;
        this.spawnFood("hyperMote", tail.x, tail.y);
      }
      if (this.crownEventTimer <= 0) {
        this.crownEventActive = false;
        this.nextCrownEventIn = 30;
      }
      return;
    }

    this.nextCrownEventIn -= dt;
    if (this.nextCrownEventIn <= 0) {
      this.crownEventActive = true;
      this.crownEventTimer = 14;
      const owner = this.worms.find(
        (w) => w.id === this.crownOwnerId && w.alive,
      );
      this.pendingEvents.push({ type: "crownEvent" });
      this.setBanner(
        "BOUNTY CROWN SURGE!",
        owner
          ? owner.isPlayer
            ? "You hold the Crown! Rivals are converging — 2× Score active!"
            : `Hunt ${owner.name} to steal the Cosmic Crown!`
          : "Score high to claim the Cosmic Crown!",
        "gold",
        3.4,
      );
    }
  }

  private checkMilestones(): void {
    const player = this.getPlayer();
    if (!player || !player.alive) return;
    for (const m of LENGTH_MILESTONES) {
      if (player.length >= m.length && !this.achievedMilestones.has(m.length)) {
        this.achievedMilestones.add(m.length);
        player.score += 150;
        this.pendingEvents.push({ type: "milestone", text: m.title });
        this.setBanner(m.title, `${m.subtitle} (+150 Bonus)`, "cyan", 3.2);
      }
    }
  }

  private updateVisualFx(dt: number): void {
    const nextParticles: SimParticle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      nextParticles.push(p);
    }
    this.particles = nextParticles;

    const nextCallouts: FloatingCallout[] = [];
    for (const c of this.callouts) {
      c.life += dt;
      if (c.life >= c.maxLife) continue;
      c.y += c.vy * dt;
      nextCallouts.push(c);
    }
    this.callouts = nextCallouts;

    const nextWaves: ShockwaveRing[] = [];
    for (const s of this.shockwaves) {
      s.life += dt;
      if (s.life >= s.maxLife) continue;
      nextWaves.push(s);
    }
    this.shockwaves = nextWaves;
  }

  private spawnParticle(opts: Omit<SimParticle, "id" | "life">): void {
    if (this.particles.length > 260) return;
    this.particles.push({ ...opts, id: this.nextId++, life: 0 });
  }

  private burstParticles(
    x: number,
    y: number,
    color: number,
    count: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = 45 + Math.random() * 145;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 3 + Math.random() * 3.5,
        color,
        alpha: 0.95,
        maxLife: 0.32 + Math.random() * 0.25,
        additive: true,
      });
    }
  }

  private addCallout(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    if (this.callouts.length > 14) {
      this.callouts.shift();
    }
    this.callouts.push({
      id: this.nextId++,
      x,
      y,
      vy: -42,
      text,
      color,
      scale,
      life: 0,
      maxLife: 1.05,
    });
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
    tone: "gold" | "cyan" | "rose",
    duration: number,
  ): void {
    this.activeBanner = { title, subtitle, tone, timer: duration };
  }

  public getHudSnapshot(): HudSnapshot {
    const player = this.getPlayer();
    const sorted = [...this.worms]
      .filter((w) => w.alive)
      .sort((a, b) => b.score - a.score);

    const playerRankIdx = player
      ? sorted.findIndex((w) => w.id === player.id)
      : -1;
    const crownOwner = this.worms.find(
      (w) => w.id === this.crownOwnerId && w.alive,
    );

    const leaderboard: LeaderboardEntry[] = sorted.slice(0, 4).map((w) => ({
      id: w.id,
      name: w.name,
      score: w.score,
      length: w.length,
      isPlayer: w.isPlayer,
      hasCrown: w.id === this.crownOwnerId,
      color: `#${w.primaryColor.toString(16).padStart(6, "0")}`,
    }));

    const blips: MinimapBlip[] = [];
    for (const w of sorted) {
      if (w.isPlayer) {
        blips.push({ x: w.x, y: w.y, kind: "player" });
      } else if (w.id === this.crownOwnerId) {
        blips.push({ x: w.x, y: w.y, kind: "crown" });
      } else if (player && w.length >= player.length) {
        blips.push({ x: w.x, y: w.y, kind: "rivalLarge" });
      } else {
        blips.push({ x: w.x, y: w.y, kind: "rivalSmall" });
      }
    }
    for (const f of this.foods) {
      if (f.kind === "moon") blips.push({ x: f.x, y: f.y, kind: "moon" });
    }
    for (const e of this.eddies) {
      blips.push({ x: e.x, y: e.y, kind: "eddy" });
    }
    for (const fl of this.flares) {
      if (fl.state !== "fading") {
        blips.push({
          x: (fl.x1 + fl.x2) * 0.5,
          y: (fl.y1 + fl.y2) * 0.5,
          kind: "flare",
        });
      }
    }

    const distEdge = player
      ? ARENA_RADIUS - Math.hypot(player.x, player.y)
      : ARENA_RADIUS;

    return {
      phase: this.phase,
      score: player ? player.score : 0,
      bestScore: Math.max(this.bestScore, player ? player.score : 0),
      length: player ? player.length : 14,
      bestLength: Math.max(this.bestLength, player ? player.length : 14),
      mass: player ? Math.round(player.mass) : 112,
      boostEnergy: player ? player.boostEnergy : 100,
      maxBoost: player ? player.maxBoost : 100,
      boosting: player ? player.boosting : false,
      hasCrown: Boolean(player && this.crownOwnerId === player.id),
      crownOwnerName: crownOwner ? crownOwner.name : null,
      crownEventActive: this.crownEventActive,
      crownEventTimer: this.crownEventTimer,
      crownTime: player ? Math.round(player.crownTime * 10) / 10 : 0,
      bountyCaptures: player ? player.bountyCaptures : 0,
      hazardsSurvived: this.hazardsSurvived,
      intensity: this.intensity,
      intensityProgress: clamp((this.runTime % 28) / 28, 0, 1),
      boundaryWarning: Boolean(
        player?.alive && distEdge < BOUNDARY_WARNING_DISTANCE,
      ),
      spawnShield: player ? player.spawnShield : 0,
      playerRank: playerRankIdx >= 0 ? playerRankIdx + 1 : sorted.length + 1,
      totalContenders: sorted.length,
      leaderboard,
      activeBanner: this.activeBanner
        ? {
            title: this.activeBanner.title,
            subtitle: this.activeBanner.subtitle,
            tone: this.activeBanner.tone,
          }
        : null,
      minimapBlips: blips,
      playerAngle: player ? player.angle : 0,
      arenaRadius: ARENA_RADIUS,
      runSummary: this.runSummary,
    };
  }
}
