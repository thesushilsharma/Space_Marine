import { PU_TYPES, UPG_DEFS } from "@/lib/game-constants";
import { Physics } from "@/lib/physics";
import {
  SHIP_SKINS,
  SM_H,
  SM_MAX_WAVES,
  SM_W,
} from "@/lib/space-marine/constants";
import type {
  ShipPlayer,
  SpaceAsteroid,
  SpaceBoss,
  SpaceBullet,
  SpaceCallout,
  SpaceDebris,
  SpaceEnemy,
  SpaceMarineEvent,
  SpaceMarineHudSnapshot,
  SpaceMarineInput,
  SpaceMarinePhase,
  SpaceMarineRunSummary,
  SpaceMarineSettings,
  SpaceParticle,
  SpacePowerup,
  SpaceShockwave,
} from "@/types/space-marine";

export class SpaceMarineWorld {
  public phase: SpaceMarinePhase = "title";
  public player: ShipPlayer = {
    x: SM_W / 2,
    y: SM_H / 2,
    vx: 0,
    vy: 0,
    rot: 0,
    av: 0,
    r: 15,
    invincible: 0,
    boost: 0,
    boostCooldown: 0,
    thrusting: false,
    boosting: false,
  };

  public asteroids: SpaceAsteroid[] = [];
  public bullets: SpaceBullet[] = [];
  public enemies: SpaceEnemy[] = [];
  public boss: SpaceBoss | null = null;
  public powerups: SpacePowerup[] = [];
  public particles: SpaceParticle[] = [];
  public debris: SpaceDebris[] = [];
  public shockwaves: SpaceShockwave[] = [];
  public callouts: SpaceCallout[] = [];
  public pendingEvents: SpaceMarineEvent[] = [];

  public frame = 0;
  public runDuration = 0;
  public score = 0;
  public bestScore = 0;
  public wave = 1;
  public lives = 3;
  public maxLives = 5;
  public combo = 0;
  public comboTimer = 0;
  public peakCombo = 0;
  public multiplier = 1;
  public ammo = 12;
  public maxAmmo = 12;
  public ammoRegen = 0;
  public bombs = 1;
  public shootCooldown = 0;
  public autoFireTimer = 0;
  public nextWaveTimer = -1;
  public announceText = "";
  public announceOpacity = 0;
  public announceTimer = 0;
  public shakeAmount = 0;

  public enemiesDestroyed = 0;
  public asteroidsCleared = 0;
  public bossesDefeated = 0;
  public powerupsCollected = 0;

  public activePU: Record<string, number> = {
    shield: 0,
    rapid: 0,
    trishot: 0,
    slow: 0,
    magnet: 0,
  };
  public upgrades: Record<string, number> = {
    speed: 0,
    fireRate: 0,
    triShot: 0,
    shield: 0,
    bomb: 0,
  };

  public runSummary: SpaceMarineRunSummary | null = null;
  private settings: SpaceMarineSettings;
  private nextId = 1;
  private prevBombPressed = false;

  constructor(settings: SpaceMarineSettings, bestScore = 0) {
    this.settings = settings;
    this.bestScore = bestScore;
    this.initTitleDemo();
  }

  public updateSettings(settings: SpaceMarineSettings): void {
    this.settings = settings;
  }

  public initTitleDemo(): void {
    this.phase = "title";
    this.clearEntities();
    this.boss = null;
    this.shakeAmount = 0;
    this.runSummary = null;

    for (let i = 0; i < 8; i++) {
      this.asteroids.push(
        this.makeAsteroid(
          Math.random() * SM_W,
          Math.random() * SM_H,
          24 + Math.random() * 18,
          0,
        ),
      );
    }
    for (let i = 0; i < 3; i++) {
      const e = this.makeEnemy(i === 0 ? "gunship" : "scout");
      e.x = 150 + i * 280;
      e.y = 140 + (i % 2) * 260;
      e.vx = (Math.random() - 0.5) * 1.4;
      e.vy = (Math.random() - 0.5) * 1.4;
      this.enemies.push(e);
    }
  }

  public startMission(settings: SpaceMarineSettings): void {
    this.settings = settings;
    this.clearEntities();
    this.phase = "playing";
    this.frame = 0;
    this.runDuration = 0;
    this.score = 0;
    this.wave = 1;
    this.lives = 3;
    this.combo = 0;
    this.comboTimer = 0;
    this.peakCombo = 0;
    this.multiplier = 1;
    this.ammo = 12;
    this.maxAmmo = 12;
    this.ammoRegen = 0;
    this.bombs = 1;
    this.shootCooldown = 0;
    this.autoFireTimer = 0;
    this.nextWaveTimer = -1;
    this.shakeAmount = 0;
    this.enemiesDestroyed = 0;
    this.asteroidsCleared = 0;
    this.bossesDefeated = 0;
    this.powerupsCollected = 0;
    this.runSummary = null;
    this.prevBombPressed = false;

    this.activePU = { shield: 0, rapid: 0, trishot: 0, slow: 0, magnet: 0 };
    this.upgrades = { speed: 0, fireRate: 0, triShot: 0, shield: 0, bomb: 0 };

    this.player = {
      x: SM_W / 2,
      y: SM_H / 2,
      vx: 0,
      vy: 0,
      rot: 0,
      av: 0,
      r: 15,
      invincible: 180,
      boost: 0,
      boostCooldown: 0,
      thrusting: false,
      boosting: false,
    };

    this.spawnWave(1);
  }

  public startNextWave(): void {
    if (this.phase !== "upgrade") return;
    this.asteroids = [];
    this.bullets = [];
    this.boss = null;
    this.wave += 1;
    this.player.invincible = 120;
    this.ammo = this.maxAmmo = Math.min(12 + this.upgrades.fireRate, 16);
    this.spawnWave(this.wave);
    this.phase = "playing";
  }

  public buyUpgrade(key: string): boolean {
    if (this.phase !== "upgrade") return false;
    const def = UPG_DEFS.find((u) => u.key === key);
    if (!def) return false;
    const cur = this.upgrades[key] ?? 0;
    if (cur >= def.max) return false;
    const cost = def.cost * (cur + 1);
    if (this.score < cost) return false;

    this.score -= cost;
    this.upgrades[key] = cur + 1;
    if (key === "bomb") {
      this.bombs = Math.min(3 + this.upgrades.bomb, this.bombs + 1);
    }
    this.pendingEvents.push({ type: "upgrade" });
    return true;
  }

  private clearEntities(): void {
    this.asteroids = [];
    this.bullets = [];
    this.enemies = [];
    this.boss = null;
    this.powerups = [];
    this.particles = [];
    this.debris = [];
    this.shockwaves = [];
    this.callouts = [];
    this.pendingEvents = [];
  }

  private spawnWave(w: number): void {
    const count = 4 + w * 2;
    const margin = 150;
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 25; tries++) {
        x = Math.random() * SM_W;
        y = Math.random() * SM_H;
        if (Physics.dist({ x, y }, this.player) >= margin) break;
      }
      this.asteroids.push(this.makeAsteroid(x, y, 28 + Math.random() * 16, 0));
    }

    if (w % 3 === 0 || w === SM_MAX_WAVES) {
      this.boss = this.makeBoss(w);
      this.pendingEvents.push({ type: "bossAppear" });
      this.announce(`WAVE ${w} • DREADNOUGHT`);
    } else {
      this.announce(`WAVE ${w}`);
    }

    if (w >= 2) {
      const eCount = Math.min(7, Math.floor((w + 1) / 2));
      for (let i = 0; i < eCount; i++) {
        this.enemies.push(
          this.makeEnemy(w >= 5 && i % 2 === 0 ? "gunship" : "scout"),
        );
      }
    }
  }

  private makeAsteroid(
    x: number,
    y: number,
    size: number,
    gen: number,
    vx?: number,
    vy?: number,
  ): SpaceAsteroid {
    const cols = [0xcbd5e1, 0x94a3b8, 0xa5b4fc, 0xfdba74];
    const col = cols[Math.floor(Math.random() * cols.length)];
    const spd =
      vx !== undefined && vy !== undefined
        ? Math.hypot(vx, vy)
        : (1.35 + this.wave * 0.22 + Math.random() * 1.1) *
          (gen > 0 ? 1.45 : 1);
    const angle =
      vx !== undefined && vy !== undefined
        ? Math.atan2(vy, vx)
        : Math.random() * Math.PI * 2;

    return {
      id: this.nextId++,
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      rot: Math.random() * Math.PI * 2,
      av: (Math.random() - 0.5) * 0.045,
      r: size * 0.88,
      size,
      gen,
      variant: Math.floor(Math.random() * 3),
      col,
      hp: gen === 1 ? 2 : 1,
      hitFlash: 0,
    };
  }

  private makeEnemy(type: "scout" | "gunship"): SpaceEnemy {
    const side = Math.floor(Math.random() * 4);
    let x = SM_W / 2;
    let y = SM_H / 2;
    if (side === 0) {
      x = Math.random() * SM_W;
      y = -32;
    } else if (side === 1) {
      x = SM_W + 32;
      y = Math.random() * SM_H;
    } else if (side === 2) {
      x = Math.random() * SM_W;
      y = SM_H + 32;
    } else {
      x = -32;
      y = Math.random() * SM_H;
    }
    const maxHp = type === "scout" ? 2 : 5;
    return {
      id: this.nextId++,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      rot: 0,
      av: 0,
      r: type === "scout" ? 15 : 21,
      hp: maxHp,
      maxHp,
      shootTimer: Math.floor(Math.random() * 40),
      hitFlash: 0,
    };
  }

  private makeBoss(wave: number): SpaceBoss {
    const maxHp = 22 + wave * 12;
    return {
      id: this.nextId++,
      x: SM_W / 2,
      y: 92,
      vx: 1.7 + wave * 0.12,
      vy: 0.6,
      rot: 0,
      av: 0.008,
      r: 56,
      hp: maxHp,
      maxHp,
      shootTimer: 0,
      teleTimer: 260,
      teleTargetX: null,
      teleTargetY: null,
      teleWarnTimer: 0,
      shieldTimer: 0,
      wave,
      hitFlash: 0,
    };
  }

  private makeBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    fromEnemy: boolean,
    color: number,
    r = 5,
  ): SpaceBullet {
    return {
      id: this.nextId++,
      x,
      y,
      vx,
      vy,
      rot: Math.atan2(vy, vx),
      av: 0,
      r,
      life: fromEnemy ? 190 : 95,
      maxLife: fromEnemy ? 190 : 95,
      fromEnemy,
      color,
      grazed: false,
    };
  }

  private makePowerup(x: number, y: number): SpacePowerup {
    const pu = PU_TYPES[Math.floor(Math.random() * PU_TYPES.length)];
    return {
      id: this.nextId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 0.9,
      vy: (Math.random() - 0.5) * 0.9,
      rot: 0,
      av: 0.025,
      r: 15,
      pu,
      life: 440,
      maxLife: 440,
    };
  }

  public step(input: SpaceMarineInput): void {
    if (
      this.phase === "paused" ||
      this.phase === "upgrade" ||
      this.phase === "gameover" ||
      this.phase === "win"
    ) {
      return;
    }

    this.frame++;
    this.shakeAmount = Math.max(0, this.shakeAmount - 0.045);

    if (this.phase === "title") {
      Physics.integrate(this.asteroids, 0.7);
      for (const a of this.asteroids) {
        Physics.wrap(a, SM_W, SM_H);
      }
      Physics.integrate(this.enemies, 0.7);
      for (const e of this.enemies) {
        Physics.wrap(e, SM_W, SM_H);
        e.rot += 0.008;
      }
      this.updateVisualFx();
      return;
    }

    this.runDuration += 1 / 60;
    const slow = this.activePU.slow > 0 ? 0.5 : 1;
    const p = this.player;
    const skin = SHIP_SKINS[this.settings.skinId];

    // Player steering & thrust
    const spd = 0.22 + this.upgrades.speed * 0.055;
    const fric = 0.98;
    p.thrusting = false;
    p.boosting = false;

    if (input.aimAngle !== null) {
      p.rot = input.aimAngle;
    } else if (input.turnAxis !== 0) {
      p.rot += input.turnAxis * 0.075;
    }

    if (input.moveVectorActive) {
      p.vx += input.moveVectorX * spd * 1.18;
      p.vy += input.moveVectorY * spd * 1.18;
      p.thrusting = true;
      if (input.aimAngle === null) {
        p.rot = Math.atan2(input.moveVectorX, -input.moveVectorY);
      }
    } else {
      if (input.thrust) {
        const t = Physics.thrust(p.rot, spd);
        p.vx += t.vx;
        p.vy += t.vy;
        p.thrusting = true;
      }
      if (input.reverse) {
        const t = Physics.thrust(p.rot + Math.PI, spd * 0.62);
        p.vx += t.vx;
        p.vy += t.vy;
      }
      if (input.strafeAxis !== 0) {
        const t = Physics.thrust(
          p.rot + (Math.PI / 2) * input.strafeAxis,
          spd * 0.72,
        );
        p.vx += t.vx;
        p.vy += t.vy;
      }
    }

    if (input.boost && p.boostCooldown === 0) {
      const t = Physics.thrust(p.rot, 5.2);
      p.vx += t.vx;
      p.vy += t.vy;
      p.boost = 14;
      p.boostCooldown = 85;
      p.boosting = true;
      this.pendingEvents.push({ type: "boost" });
      this.spawnFx(p.x, p.y, 10, skin.glowColor, 2.8, 3.2, 22);
      this.shockwaves.push({
        id: this.nextId++,
        x: p.x,
        y: p.y,
        startRadius: 10,
        endRadius: 54,
        color: skin.glowColor,
        life: 0,
        maxLife: 18,
      });
    }
    if (p.boostCooldown > 0) p.boostCooldown--;
    if (p.boost > 0) {
      p.boost--;
      p.boosting = true;
    }

    if (input.smartBomb && !this.prevBombPressed) {
      this.triggerSmartBomb();
    }
    this.prevBombPressed = input.smartBomb;

    Physics.clampSpeed(p, p.boosting ? 9.5 : 5.8 + this.upgrades.speed * 0.55);
    p.vx *= fric;
    p.vy *= fric;
    p.x += p.vx * slow;
    p.y += p.vy * slow;
    Physics.wrap(p, SM_W, SM_H);
    if (p.invincible > 0) p.invincible--;

    // Engine trail particles
    if ((p.thrusting || p.boosting) && this.frame % 2 === 0) {
      const bx = p.x - Math.sin(p.rot) * 16;
      const by = p.y + Math.cos(p.rot) * 16;
      this.spawnFx(
        bx,
        by,
        p.boosting ? 2 : 1,
        p.boosting ? 0x38bdf8 : skin.trimColor,
        1.1,
        p.boosting ? 3.5 : 2.2,
        16,
      );
    }

    // Weapons
    if (this.shootCooldown > 0) this.shootCooldown--;
    if (input.fire && this.shootCooldown === 0) {
      this.fire();
    }
    if (this.activePU.rapid > 0) {
      this.autoFireTimer++;
      if (this.autoFireTimer >= 5) {
        this.autoFireTimer = 0;
        this.fire();
      }
    } else {
      this.autoFireTimer = 0;
    }

    // Ammo regen
    this.ammoRegen++;
    if (
      this.ammoRegen >= 56 - this.upgrades.fireRate * 7 &&
      this.ammo < this.maxAmmo
    ) {
      this.ammo++;
      this.ammoRegen = 0;
    }

    // Passive shield upgrade
    if (
      this.upgrades.shield > 0 &&
      this.activePU.shield < 80 &&
      this.frame % (140 - this.upgrades.shield * 25) === 0
    ) {
      this.activePU.shield = Math.min(480, this.activePU.shield + 110);
    }

    // Decay power-ups
    for (const k of Object.keys(this.activePU)) {
      if (this.activePU[k] > 0) {
        this.activePU[k] = Math.max(0, this.activePU[k] - slow);
      }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }

    if (this.announceTimer > 0) {
      this.announceTimer--;
      if (this.announceTimer < 25) {
        this.announceOpacity = Math.max(0, this.announceTimer / 25);
      }
      if (this.announceTimer === 0) this.announceOpacity = 0;
    }

    // Bullets
    Physics.integrate(this.bullets, slow);
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life--;
      const off = b.x < -30 || b.x > SM_W + 30 || b.y < -30 || b.y > SM_H + 30;
      if (b.life <= 0 || off) {
        this.bullets.splice(i, 1);
        continue;
      }

      if (!b.fromEnemy) {
        let hit = false;
        for (let j = this.asteroids.length - 1; j >= 0; j--) {
          if (Physics.hit(b, this.asteroids[j])) {
            const ast = this.asteroids[j];
            ast.hp--;
            ast.hitFlash = 6;
            this.spawnFx(b.x, b.y, 5, b.color, 1.8, 2.5, 18);
            if (ast.hp <= 0) {
              this.explodeAsteroid(ast);
              this.asteroids.splice(j, 1);
            }
            this.bullets.splice(i, 1);
            hit = true;
            break;
          }
        }
        if (hit) continue;

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          if (Physics.hit(b, this.enemies[j])) {
            const en = this.enemies[j];
            en.hp--;
            en.hitFlash = 7;
            this.spawnFx(b.x, b.y, 6, 0xfb923c, 2.2, 2.5, 20);
            if (en.hp <= 0) {
              this.destroyEnemy(en);
              this.enemies.splice(j, 1);
            }
            this.bullets.splice(i, 1);
            hit = true;
            break;
          }
        }
        if (hit) continue;

        if (this.boss && Physics.hit(b, this.boss)) {
          if (this.boss.shieldTimer > 0) {
            this.spawnFx(b.x, b.y, 4, 0x38bdf8, 1.8, 2, 14);
          } else {
            this.boss.hp--;
            this.boss.hitFlash = 5;
            this.spawnFx(b.x, b.y, 7, 0xf43f5e, 2.4, 2.8, 22);
            this.addScore(18 * this.multiplier);
            if (this.boss.hp <= 0) {
              this.destroyBoss(this.boss);
              this.boss = null;
            }
          }
          this.bullets.splice(i, 1);
        }
      } else {
        if (Physics.hit(b, p)) {
          this.bullets.splice(i, 1);
          this.hitPlayer();
        } else if (!b.grazed && Physics.hit(b, p, 22)) {
          b.grazed = true;
          this.ammo = Math.min(this.maxAmmo, this.ammo + 1);
          this.addScore(50 * this.multiplier);
          this.addCallout(
            p.x,
            p.y - 24,
            `GRAZE +${50 * this.multiplier}`,
            0x67e8f9,
            0.9,
          );
          this.pendingEvents.push({ type: "graze" });
        }
      }
    }

    // Asteroids
    Physics.integrate(this.asteroids, slow);
    for (const a of this.asteroids) {
      Physics.wrap(a, SM_W, SM_H);
      if (a.hitFlash > 0) a.hitFlash--;
      if (Physics.hit(a, p)) {
        this.hitPlayer();
      }
    }

    // Enemies AI
    Physics.integrate(this.enemies, slow);
    for (const e of this.enemies) {
      Physics.wrap(e, SM_W, SM_H);
      if (e.hitFlash > 0) e.hitFlash--;
      const ang = Physics.angleTo(e, p);
      const chaseSpd = e.type === "scout" ? 2.0 : 1.35;
      e.vx += (Math.cos(ang) * chaseSpd - e.vx) * 0.04;
      e.vy += (Math.sin(ang) * chaseSpd - e.vy) * 0.04;
      e.rot = ang + Math.PI / 2;
      e.shootTimer += slow;

      const interval = e.type === "scout" ? 95 : 64;
      if (e.shootTimer >= interval) {
        e.shootTimer = 0;
        const bSpd = e.type === "scout" ? 4.2 : 3.2;
        this.bullets.push(
          this.makeBullet(
            e.x,
            e.y,
            Math.cos(ang) * bSpd,
            Math.sin(ang) * bSpd,
            true,
            0xff4d4d,
            5,
          ),
        );
        if (e.type === "gunship") {
          for (const off of [-0.22, 0.22]) {
            this.bullets.push(
              this.makeBullet(
                e.x,
                e.y,
                Math.cos(ang + off) * bSpd,
                Math.sin(ang + off) * bSpd,
                true,
                0xff922b,
                4,
              ),
            );
          }
        }
      }

      if (Physics.hit(e, p)) {
        this.hitPlayer();
      }
    }

    // Boss AI with telegraphed warp!
    if (this.boss) {
      const b = this.boss;
      if (b.hitFlash > 0) b.hitFlash--;
      b.x += b.vx * slow;
      b.y += b.vy * slow;
      b.rot += b.av * slow;
      if (b.x < 75 || b.x > SM_W - 75) b.vx *= -1;
      if (b.y < 65 || b.y > SM_H * 0.44) b.vy *= -1;

      const ratio = b.hp / b.maxHp;
      const interval = Math.max(22, 58 - this.wave * 4);
      b.shootTimer += slow;
      if (b.shootTimer >= interval) {
        b.shootTimer = 0;
        const spread = ratio < 0.4 ? 7 : ratio < 0.7 ? 5 : 3;
        const bSpd = 2.9 + this.wave * 0.3;
        for (let i = 0; i < spread; i++) {
          const a =
            Physics.angleTo(b, p) +
            (i - (spread - 1) / 2) * (0.2 + (1 - ratio) * 0.14);
          this.bullets.push(
            this.makeBullet(
              b.x + Math.cos(a) * 60,
              b.y + Math.sin(a) * 60,
              Math.cos(a) * bSpd,
              Math.sin(a) * bSpd,
              true,
              0xff2a55,
              5.5,
            ),
          );
        }
        if (ratio < 0.5 && this.enemies.length < 4 && Math.random() < 0.08) {
          this.enemies.push(this.makeEnemy("scout"));
        }
      }

      // Telegraphed phase-3 warp
      if (ratio < 0.45) {
        if (b.teleWarnTimer > 0) {
          b.teleWarnTimer -= slow;
          if (
            b.teleWarnTimer <= 0 &&
            b.teleTargetX !== null &&
            b.teleTargetY !== null
          ) {
            this.spawnFx(b.x, b.y, 18, 0xf43f5e, 3, 3, 24);
            b.x = b.teleTargetX;
            b.y = b.teleTargetY;
            b.teleTargetX = null;
            b.teleTargetY = null;
            this.shockwaves.push({
              id: this.nextId++,
              x: b.x,
              y: b.y,
              startRadius: 15,
              endRadius: 95,
              color: 0xf43f5e,
              life: 0,
              maxLife: 24,
            });
            b.teleTimer = 280;
          }
        } else {
          b.teleTimer -= slow;
          if (b.teleTimer <= 0) {
            b.teleTargetX = Math.random() * (SM_W - 220) + 110;
            b.teleTargetY = Math.random() * (SM_H * 0.34) + 70;
            b.teleWarnTimer = 55;
          }
        }
      }
      b.shieldTimer = Math.max(0, b.shieldTimer - slow);

      if (Physics.hit(b, p)) {
        this.hitPlayer();
      }
    }

    // Power-ups
    Physics.integrate(this.powerups, slow);
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      Physics.wrap(pu, SM_W, SM_H);
      pu.life--;
      if (this.activePU.magnet > 0 && Physics.dist(pu, p) < 160) {
        const a = Physics.angleTo(pu, p);
        pu.vx += Math.cos(a) * 0.65;
        pu.vy += Math.sin(a) * 0.65;
      }
      if (Physics.hit(pu, p, 10)) {
        this.collectPowerup(pu);
        this.powerups.splice(i, 1);
        continue;
      }
      if (pu.life <= 0) {
        this.powerups.splice(i, 1);
      }
    }

    this.updateVisualFx();

    // Wave completion check
    if (
      this.asteroids.length === 0 &&
      this.enemies.length === 0 &&
      !this.boss &&
      this.nextWaveTimer < 0 &&
      this.phase === "playing"
    ) {
      this.nextWaveTimer = 80;
      this.pendingEvents.push({ type: "waveClear" });
      this.announce(`WAVE ${this.wave} CLEARED!`);
    }
    if (this.nextWaveTimer > 0) {
      this.nextWaveTimer--;
      if (this.nextWaveTimer === 0) {
        this.nextWaveTimer = -1;
        if (this.wave >= SM_MAX_WAVES) {
          this.finishMission("win");
        } else {
          this.phase = "upgrade";
        }
      }
    }
  }

  private fire(): void {
    if (this.ammo <= 0 || this.shootCooldown > 0) return;
    const p = this.player;
    const rate = this.upgrades.fireRate + (this.activePU.rapid > 0 ? 2 : 0);
    this.shootCooldown = Math.max(5, 13 - rate * 2);
    this.ammo = Math.max(0, this.ammo - 1);

    const spd = 11.8;
    const bx = p.x + Math.sin(p.rot) * 22;
    const by = p.y - Math.cos(p.rot) * 22;
    const isTri = this.activePU.trishot > 0 || this.upgrades.triShot > 0;
    const col =
      this.activePU.rapid > 0
        ? 0xff9f1c
        : isTri
          ? 0x34d399
          : SHIP_SKINS[this.settings.skinId].hullColor;

    this.bullets.push(
      this.makeBullet(
        bx,
        by,
        Math.sin(p.rot) * spd,
        -Math.cos(p.rot) * spd,
        false,
        col,
        5,
      ),
    );
    if (isTri) {
      for (const off of [-0.21, 0.21]) {
        const a = p.rot + off;
        this.bullets.push(
          this.makeBullet(
            bx,
            by,
            Math.sin(a) * spd,
            -Math.cos(a) * spd,
            false,
            col,
            4,
          ),
        );
      }
      this.pendingEvents.push({ type: "triShot" });
    } else {
      this.pendingEvents.push({ type: "laser" });
    }
    this.spawnFx(bx, by, 4, col, 1.8, 2.2, 12);
  }

  private triggerSmartBomb(free = false): void {
    if (!free && this.bombs <= 0) return;
    if (!free) this.bombs--;

    const p = this.player;
    this.pendingEvents.push({ type: "smartBomb" });
    this.addShake(0.85);
    this.addCallout(p.x, p.y - 30, "SMART BOMB!", 0xfb7185, 1.3);
    this.spawnFx(p.x, p.y, 48, 0xf43f5e, 5.2, 4.2, 42);
    this.spawnFx(p.x, p.y, 26, 0xffffff, 4.2, 2.8, 30);
    this.shockwaves.push({
      id: this.nextId++,
      x: p.x,
      y: p.y,
      startRadius: 16,
      endRadius: 290,
      color: 0xfb7185,
      life: 0,
      maxLife: 28,
    });

    // Clear enemy bullets on screen!
    this.bullets = this.bullets.filter((b) => !b.fromEnemy);

    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      if (Physics.dist(this.asteroids[i], p) < 270) {
        this.explodeAsteroid(this.asteroids[i]);
        this.asteroids.splice(i, 1);
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (Physics.dist(this.enemies[i], p) < 270) {
        this.destroyEnemy(this.enemies[i]);
        this.enemies.splice(i, 1);
      }
    }
    if (this.boss && Physics.dist(this.boss, p) < 290) {
      this.boss.hp = Math.max(1, this.boss.hp - 6);
      this.boss.hitFlash = 10;
    }
  }

  private explodeAsteroid(a: SpaceAsteroid): void {
    this.asteroidsCleared++;
    this.pendingEvents.push({ type: "asteroidBreak", size: a.size });
    this.addShake(a.size > 24 ? 0.22 : 0.1);
    this.spawnFx(a.x, a.y, 12, a.col, 3.0, 3.4, 28);
    this.spawnDebris(a.x, a.y, a.col, 6);

    if (a.size > 15 && a.gen < 2) {
      const ns = a.size * 0.54;
      for (let i = 0; i < 2; i++) {
        this.asteroids.push(
          this.makeAsteroid(
            a.x,
            a.y,
            ns,
            a.gen + 1,
            a.vx + (Math.random() - 0.5) * 2.2,
            a.vy + (Math.random() - 0.5) * 2.2,
          ),
        );
      }
    }

    const dropChance = 0.14 + this.upgrades.bomb * 0.03;
    if (Math.random() < dropChance) {
      this.powerups.push(this.makePowerup(a.x, a.y));
    }

    const pts = (a.gen === 0 ? 120 : a.gen === 1 ? 65 : 35) * this.multiplier;
    this.addScore(pts);
    this.incCombo();
    this.addCallout(a.x, a.y - 12, `+${pts}`, 0xe2e8f0, 0.9);
  }

  private destroyEnemy(e: SpaceEnemy): void {
    this.enemiesDestroyed++;
    this.pendingEvents.push({
      type: "enemyBoom",
      isGunship: e.type === "gunship",
    });
    this.addShake(e.type === "gunship" ? 0.38 : 0.22);
    this.spawnFx(e.x, e.y, 20, 0xfb923c, 3.6, 3.8, 32);
    this.spawnDebris(e.x, e.y, 0xf97316, 8);
    this.shockwaves.push({
      id: this.nextId++,
      x: e.x,
      y: e.y,
      startRadius: 10,
      endRadius: e.type === "gunship" ? 72 : 52,
      color: 0xfb923c,
      life: 0,
      maxLife: 20,
    });

    if (Math.random() < 0.34) {
      this.powerups.push(this.makePowerup(e.x, e.y));
    }
    const pts = (e.type === "scout" ? 250 : 500) * this.multiplier;
    this.addScore(pts);
    this.incCombo();
    this.addCallout(e.x, e.y - 16, `+${pts}`, 0xfdba74, 1.05);
  }

  private destroyBoss(b: SpaceBoss): void {
    this.bossesDefeated++;
    this.pendingEvents.push({ type: "bossBoom" });
    this.addShake(1.0);
    this.spawnFx(b.x, b.y, 70, 0xf43f5e, 5.5, 4.8, 52);
    this.spawnFx(b.x, b.y, 40, 0xfde047, 4.2, 3.6, 44);
    this.spawnDebris(b.x, b.y, 0xfb923c, 16);
    this.shockwaves.push({
      id: this.nextId++,
      x: b.x,
      y: b.y,
      startRadius: 20,
      endRadius: 220,
      color: 0xfde047,
      life: 0,
      maxLife: 34,
    });
    for (let k = 0; k < 4; k++) {
      this.powerups.push(
        this.makePowerup(
          b.x + (Math.random() - 0.5) * 90,
          b.y + (Math.random() - 0.5) * 90,
        ),
      );
    }
    const pts = 3000 * this.multiplier;
    this.addScore(pts);
    this.addCallout(b.x, b.y - 24, `DREADNOUGHT DOWN! +${pts}`, 0xfde047, 1.35);
  }

  private collectPowerup(pu: SpacePowerup): void {
    this.powerupsCollected++;
    this.pendingEvents.push({ type: "powerup", id: pu.pu.id });
    this.spawnFx(pu.x, pu.y, 16, pu.pu.color, 2.8, 3.2, 26);
    this.shockwaves.push({
      id: this.nextId++,
      x: pu.x,
      y: pu.y,
      startRadius: 8,
      endRadius: 48,
      color: pu.pu.color,
      life: 0,
      maxLife: 18,
    });
    this.addCallout(pu.x, pu.y - 16, pu.pu.label, pu.pu.color, 1.05);

    switch (pu.pu.id) {
      case "shield":
        this.activePU.shield = 420;
        break;
      case "rapid":
        this.activePU.rapid = 320;
        break;
      case "trishot":
        this.activePU.trishot = 320;
        break;
      case "slow":
        this.activePU.slow = 320;
        break;
      case "bomb":
        if (this.bombs < 3 + this.upgrades.bomb) {
          this.bombs++;
        } else {
          this.triggerSmartBomb(true);
        }
        break;
      case "life":
        this.lives = Math.min(this.maxLives, this.lives + 1);
        break;
      case "magnet":
        this.activePU.magnet = 360;
        break;
    }
  }

  private hitPlayer(): void {
    const p = this.player;
    if (p.invincible > 0) return;

    if (this.activePU.shield > 0) {
      this.activePU.shield = 0;
      p.invincible = 60;
      this.pendingEvents.push({ type: "shieldAbsorb" });
      this.addShake(0.35);
      this.spawnFx(p.x, p.y, 20, 0x38bdf8, 3.4, 3.2, 28);
      this.addCallout(p.x, p.y - 20, "SHIELD BROKEN!", 0x38bdf8, 1.1);
      return;
    }

    this.lives--;
    p.invincible = 165;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.addShake(0.75);
    this.spawnFx(p.x, p.y, 28, 0x22e8ff, 3.8, 3.5, 34);
    this.shockwaves.push({
      id: this.nextId++,
      x: p.x,
      y: p.y,
      startRadius: 12,
      endRadius: 90,
      color: 0xf43f5e,
      life: 0,
      maxLife: 24,
    });

    if (this.lives <= 0) {
      this.spawnFx(p.x, p.y, 56, 0xf43f5e, 5.2, 4.5, 48);
      this.finishMission("gameover");
    } else {
      this.pendingEvents.push({ type: "hit" });
    }
  }

  private finishMission(outcome: "win" | "gameover"): void {
    this.phase = outcome;
    const isNewBest = this.score > this.bestScore;
    if (isNewBest) this.bestScore = this.score;

    this.pendingEvents.push({ type: outcome });
    this.runSummary = {
      outcome,
      score: this.score,
      bestScore: this.bestScore,
      isNewBest,
      wave: this.wave,
      enemiesDestroyed: this.enemiesDestroyed,
      asteroidsCleared: this.asteroidsCleared,
      bossesDefeated: this.bossesDefeated,
      peakCombo: this.peakCombo,
      powerupsCollected: this.powerupsCollected,
      duration: Math.round(this.runDuration * 10) / 10,
      timestamp: Date.now(),
    };
  }

  private addScore(pts: number): void {
    this.score += pts;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
  }

  private incCombo(): void {
    this.combo++;
    this.peakCombo = Math.max(this.peakCombo, this.combo);
    this.comboTimer = 140;
    this.multiplier = Math.min(8, 1 + Math.floor(this.combo / 5));
  }

  private announce(text: string): void {
    this.announceText = text;
    this.announceOpacity = 1;
    this.announceTimer = 95;
  }

  private addShake(amount: number): void {
    this.shakeAmount = Math.min(
      1.2,
      this.shakeAmount + amount * this.settings.screenShake,
    );
  }

  private spawnFx(
    x: number,
    y: number,
    count: number,
    color: number,
    speed: number,
    size = 3,
    maxLife = 36,
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 280) break;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.9);
      const ml = maxLife + Math.random() * 14;
      this.particles.push({
        id: this.nextId++,
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: size * (0.5 + Math.random() * 0.7),
        color,
        alpha: 0.95,
        life: ml,
        maxLife: ml,
        additive: true,
      });
    }
  }

  private spawnDebris(x: number, y: number, color: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      if (this.debris.length > 100) break;
      const a = Math.random() * Math.PI * 2;
      const s = 1.4 + Math.random() * 2.8;
      const ml = 60 + Math.random() * 35;
      this.debris.push({
        id: this.nextId++,
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        rot: Math.random() * Math.PI * 2,
        av: (Math.random() - 0.5) * 0.08,
        size: 5 + Math.random() * 6,
        color,
        life: ml,
        maxLife: ml,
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
    if (this.callouts.length > 14) {
      this.callouts.shift();
    }
    this.callouts.push({
      id: this.nextId++,
      x,
      y,
      vy: -0.7,
      text,
      color,
      scale,
      life: 52,
      maxLife: 52,
    });
  }

  private updateVisualFx(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.x += d.vx;
      d.y += d.vy;
      d.vx *= 0.97;
      d.vy *= 0.97;
      d.rot += d.av;
      d.life--;
      if (d.life <= 0) this.debris.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life++;
      if (s.life >= s.maxLife) this.shockwaves.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y += c.vy;
      c.life--;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  public getHudSnapshot(): SpaceMarineHudSnapshot {
    return {
      phase: this.phase,
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      maxWaves: SM_MAX_WAVES,
      lives: this.lives,
      maxLives: this.maxLives,
      multiplier: this.multiplier,
      combo: this.combo,
      comboTimer: this.comboTimer,
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      bombs: this.bombs,
      boostCooldown: this.player.boostCooldown,
      bossHp: this.boss ? this.boss.hp : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 100,
      showBoss: Boolean(this.boss),
      activePU: { ...this.activePU },
      upgrades: { ...this.upgrades },
      announceText: this.announceText,
      announceOpacity: this.announceOpacity,
      minimapEntities: {
        asteroids: this.asteroids.map((a) => ({ x: a.x, y: a.y })),
        enemies: this.enemies.map((e) => ({ x: e.x, y: e.y })),
        boss: this.boss ? { x: this.boss.x, y: this.boss.y } : null,
        powerups: this.powerups.map((pu) => ({
          x: pu.x,
          y: pu.y,
          color: `#${pu.pu.color.toString(16).padStart(6, "0")}`,
        })),
        player: { x: this.player.x, y: this.player.y, rot: this.player.rot },
      },
      runSummary: this.runSummary,
    };
  }
}
