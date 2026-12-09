import {
  Application,
  BitmapFont,
  BitmapText,
  Container,
  Graphics,
  Sprite,
} from "pixi.js";
import { SHIP_SKINS, SM_H, SM_W } from "@/lib/space-marine/constants";
import type { SpaceMarineWorld } from "@/lib/space-marine/simulation";
import {
  createSpaceMarineTextures,
  type SpaceMarineTextures,
} from "@/lib/space-marine/textures";
import type { SpaceMarineSettings } from "@/types/space-marine";

interface BgStar {
  sprite: Sprite;
  nx: number;
  ny: number;
  parallax: number;
  twinklePhase: number;
  baseAlpha: number;
}

interface BgNebula {
  sprite: Sprite;
  nx: number;
  ny: number;
  parallax: number;
}

export class SpaceMarineRenderer {
  public app: Application;
  private textures!: SpaceMarineTextures;
  private hostElement: HTMLElement;
  private destroyed = false;

  private bgLayer = new Container();
  private worldLayer = new Container();
  private frameLayer = new Container();
  private entityLayer = new Container();
  private fxLayer = new Container();
  private textLayer = new Container();
  private overlayLayer = new Container();

  private frameGfx = new Graphics();
  private auraGfx = new Graphics();
  private fxGfx = new Graphics();
  private overlayGfx = new Graphics();

  private bgStars: BgStar[] = [];
  private bgNebulas: BgNebula[] = [];

  private shipGlow!: Sprite;
  private shipThruster!: Sprite;
  private shipHull!: Sprite;
  private shipTrim!: Sprite;
  private bossSprite!: Sprite;
  private bossGlow!: Sprite;

  private asteroidPool: Sprite[] = [];
  private enemyPool: Sprite[] = [];
  private bulletPool: Sprite[] = [];
  private powerupPool: Sprite[] = [];
  private powerupLabelPool: BitmapText[] = [];
  private particlePool: Sprite[] = [];
  private debrisPool: Sprite[] = [];
  private calloutPool: BitmapText[] = [];

  private playScale = 1;
  private playOffX = 0;
  private playOffY = 0;
  private timeAccum = 0;

  constructor(hostElement: HTMLElement) {
    this.hostElement = hostElement;
    this.app = new Application();
  }

  public async init(): Promise<void> {
    await this.app.init({
      resizeTo: this.hostElement,
      background: 0x040612,
      backgroundAlpha: 1,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      preference: "webgl",
    });

    if (this.destroyed) {
      this.app.destroy(
        { removeView: true, releaseGlobalResources: true },
        { children: true, texture: true, textureSource: true },
      );
      return;
    }

    this.app.canvas.style.display = "block";
    this.app.canvas.style.width = "100%";
    this.app.canvas.style.height = "100%";
    this.hostElement.appendChild(this.app.canvas);

    this.textures = createSpaceMarineTextures();

    BitmapFont.install({
      name: "SpaceMarineHud",
      style: {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 22,
        fontWeight: "800",
        fill: 0xffffff,
        stroke: { color: 0x030612, width: 4 },
      },
    });

    this.setupBackground();
    this.setupPlayfieldFrame();

    this.shipGlow = new Sprite({
      texture: this.textures.glowSoft,
      anchor: 0.5,
      blendMode: "add",
    });
    this.shipThruster = new Sprite({
      texture: this.textures.thrusterFlame,
      anchor: { x: 0.5, y: 0 },
      blendMode: "add",
    });
    this.shipHull = new Sprite({
      texture: this.textures.shipHull,
      anchor: 0.5,
    });
    this.shipTrim = new Sprite({
      texture: this.textures.shipTrim,
      anchor: 0.5,
    });

    this.bossGlow = new Sprite({
      texture: this.textures.glowSoft,
      anchor: 0.5,
      blendMode: "add",
      visible: false,
    });
    this.bossSprite = new Sprite({
      texture: this.textures.bossDreadnought,
      anchor: 0.5,
      visible: false,
    });

    this.frameLayer.addChild(this.frameGfx);
    this.entityLayer.addChild(
      this.auraGfx,
      this.shipGlow,
      this.shipThruster,
      this.shipHull,
      this.shipTrim,
      this.bossGlow,
      this.bossSprite,
    );
    this.fxLayer.addChild(this.fxGfx);
    this.overlayLayer.addChild(this.overlayGfx);

    this.worldLayer.addChild(
      this.frameLayer,
      this.entityLayer,
      this.fxLayer,
      this.textLayer,
    );
    this.app.stage.addChild(this.bgLayer, this.worldLayer, this.overlayLayer);
  }

  private setupBackground(): void {
    const nebulaColors = [0x17143b, 0x2b0c3d, 0x092c47, 0x10283d, 0x240f3b];
    for (let i = 0; i < 12; i++) {
      const sp = new Sprite({
        texture: this.textures.nebulaCloud,
        anchor: 0.5,
        tint: nebulaColors[i % nebulaColors.length],
        alpha: 0.36,
      });
      sp.scale.set(2.8 + (i % 4) * 1.1);
      sp.rotation = (i * 0.9) % (Math.PI * 2);
      this.bgLayer.addChild(sp);
      this.bgNebulas.push({
        sprite: sp,
        nx: ((i * 37) % 100) / 100,
        ny: ((i * 53) % 100) / 100,
        parallax: 0.1 + (i % 3) * 0.04,
      });
    }

    const starCols = [0xffffff, 0xbae6fd, 0xfde68a, 0xe9d5ff, 0xa5f3fc];
    for (let i = 0; i < 150; i++) {
      const sp = new Sprite({
        texture: this.textures.starDot,
        anchor: 0.5,
        tint: starCols[i % starCols.length],
      });
      const isFar = i < 95;
      sp.scale.set(isFar ? 0.15 + (i % 4) * 0.04 : 0.28 + (i % 4) * 0.06);
      this.bgLayer.addChild(sp);
      this.bgStars.push({
        sprite: sp,
        nx: ((i * 73) % 1000) / 1000,
        ny: ((i * 419) % 1000) / 1000,
        parallax: isFar ? 0.05 : 0.14,
        twinklePhase: i * 0.8,
        baseAlpha: isFar ? 0.35 + (i % 4) * 0.1 : 0.55 + (i % 3) * 0.12,
      });
    }
  }

  private setupPlayfieldFrame(): void {
    const g = this.frameGfx;
    g.clear();
    // Subtle tactical grid inside logical playfield
    for (let x = 130; x < SM_W; x += 130) {
      g.moveTo(x, 0)
        .lineTo(x, SM_H)
        .stroke({ width: 1, color: 0x1e293b, alpha: 0.28 });
    }
    for (let y = 124; y < SM_H; y += 124) {
      g.moveTo(0, y)
        .lineTo(SM_W, y)
        .stroke({ width: 1, color: 0x1e293b, alpha: 0.28 });
    }
    // Crisp warp-zone border
    g.roundRect(0, 0, SM_W, SM_H, 16).stroke({
      width: 2.5,
      color: 0x22d3ee,
      alpha: 0.28,
    });
  }

  public screenToWorld(
    screenX: number,
    screenY: number,
  ): { x: number; y: number } {
    return {
      x: (screenX - this.playOffX) / Math.max(0.01, this.playScale),
      y: (screenY - this.playOffY) / Math.max(0.01, this.playScale),
    };
  }

  public render(
    world: SpaceMarineWorld,
    settings: SpaceMarineSettings,
    dt: number,
  ): void {
    if (this.destroyed || !this.app.renderer) return;
    this.timeAccum += dt;

    const sw = this.app.screen.width || SM_W;
    const sh = this.app.screen.height || SM_H;
    const padX = sw < 680 ? 8 : 24;
    const padY = sw < 680 ? 8 : 24;
    const scale = Math.min((sw - padX * 2) / SM_W, (sh - padY * 2) / SM_H);
    this.playScale = Math.max(0.25, scale);
    this.playOffX = (sw - SM_W * this.playScale) * 0.5;
    this.playOffY = (sh - SM_H * this.playScale) * 0.5;

    const shakeMag = world.shakeAmount * 14;
    const sx = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const sy = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    this.worldLayer.scale.set(this.playScale);
    this.worldLayer.position.set(this.playOffX + sx, this.playOffY + sy);

    this.renderBackground(world, sw, sh);
    this.renderPlayer(world, settings);
    this.renderAsteroids(world);
    this.renderEnemiesAndBoss(world);
    this.renderBullets(world, settings);
    this.renderPowerups(world);
    this.renderFx(world);
    this.renderOverlay(world, sw, sh);
  }

  private renderBackground(
    world: SpaceMarineWorld,
    sw: number,
    sh: number,
  ): void {
    const px =
      world.phase === "title"
        ? Math.sin(this.timeAccum * 0.2) * 140
        : world.player.x - SM_W * 0.5;
    const py =
      world.phase === "title"
        ? Math.cos(this.timeAccum * 0.16) * 90
        : world.player.y - SM_H * 0.5;

    for (const n of this.bgNebulas) {
      let x = (n.nx * sw - px * n.parallax) % (sw + 320);
      let y = (n.ny * sh - py * n.parallax) % (sh + 320);
      if (x < -160) x += sw + 320;
      if (y < -160) y += sh + 320;
      n.sprite.position.set(x, y);
    }

    for (const s of this.bgStars) {
      let x = (s.nx * sw - px * s.parallax) % sw;
      let y = (s.ny * sh - py * s.parallax) % sh;
      if (x < 0) x += sw;
      if (y < 0) y += sh;
      s.sprite.position.set(x, y);
      s.sprite.alpha =
        s.baseAlpha + Math.sin(this.timeAccum * 2.5 + s.twinklePhase) * 0.18;
    }
  }

  private renderPlayer(
    world: SpaceMarineWorld,
    settings: SpaceMarineSettings,
  ): void {
    const showPlayer = world.phase !== "title";
    this.shipGlow.visible = showPlayer;
    this.shipThruster.visible =
      showPlayer && (world.player.thrusting || world.player.boosting);
    this.shipHull.visible = showPlayer;
    this.shipTrim.visible = showPlayer;

    this.auraGfx.clear();
    if (!showPlayer) return;

    const p = world.player;
    const skin = SHIP_SKINS[settings.skinId];
    const blinkAlpha =
      p.invincible > 0 ? (Math.sin(this.timeAccum * 28) > 0 ? 0.92 : 0.28) : 1;

    const pu = world.activePU;
    const trimCol =
      pu.rapid > 0 ? 0xff9f1c : pu.trishot > 0 ? 0x34d399 : skin.hullColor;

    this.shipGlow.position.set(p.x, p.y);
    this.shipGlow.scale.set(p.boosting ? 0.85 : 0.52);
    this.shipGlow.tint = p.boosting ? 0x38bdf8 : skin.glowColor;
    this.shipGlow.alpha = (p.boosting ? 0.58 : 0.3) * blinkAlpha;

    this.shipHull.position.set(p.x, p.y);
    this.shipHull.rotation = p.rot;
    this.shipHull.scale.set(0.42);
    this.shipHull.tint = 0xffffff;
    this.shipHull.alpha = blinkAlpha;

    this.shipTrim.position.set(p.x, p.y);
    this.shipTrim.rotation = p.rot;
    this.shipTrim.scale.set(0.42);
    this.shipTrim.tint = trimCol;
    this.shipTrim.alpha = blinkAlpha;

    if (this.shipThruster.visible) {
      const flicker = 0.85 + Math.random() * 0.35;
      const backX = p.x - Math.sin(p.rot) * 14;
      const backY = p.y + Math.cos(p.rot) * 14;
      this.shipThruster.position.set(backX, backY);
      this.shipThruster.rotation = p.rot;
      this.shipThruster.scale.set(
        p.boosting ? 0.55 : 0.36,
        (p.boosting ? 0.72 : 0.44) * flicker,
      );
      this.shipThruster.tint = p.boosting ? 0x38bdf8 : 0xfb923c;
      this.shipThruster.alpha = 0.9 * blinkAlpha;
    }

    // Shield & Magnet & Invincible rings
    if (pu.shield > 0 || p.invincible > 0) {
      const activeShield = pu.shield > 0;
      const t = activeShield ? pu.shield : p.invincible;
      const alpha =
        Math.min(1, t / 45) * (0.55 + 0.25 * Math.sin(this.timeAccum * 12));
      const col = activeShield ? 0x38bdf8 : skin.glowColor;
      this.auraGfx
        .circle(p.x, p.y, 26)
        .stroke({ width: 2.5, color: col, alpha });
      this.auraGfx
        .circle(p.x, p.y, 33)
        .stroke({ width: 1.2, color: col, alpha: alpha * 0.4 });
    }
    if (pu.magnet > 0) {
      this.auraGfx.circle(p.x, p.y, 120).stroke({
        width: 1.5,
        color: 0xfde047,
        alpha: 0.22 + 0.1 * Math.sin(this.timeAccum * 8),
      });
    }
  }

  private renderAsteroids(world: SpaceMarineWorld): void {
    let idx = 0;
    for (const a of world.asteroids) {
      let sp = this.asteroidPool[idx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.asteroidVariants[0],
          anchor: 0.5,
        });
        this.entityLayer.addChild(sp);
        this.asteroidPool.push(sp);
      }
      idx++;
      sp.visible = true;
      sp.texture =
        this.textures.asteroidVariants[
          a.variant % this.textures.asteroidVariants.length
        ];
      sp.position.set(a.x, a.y);
      sp.rotation = a.rot;
      sp.scale.set((a.size * 2.2) / 128);
      sp.tint = a.hitFlash > 0 ? 0xffffff : a.col;
    }
    for (let i = idx; i < this.asteroidPool.length; i++) {
      this.asteroidPool[i].visible = false;
    }
  }

  private renderEnemiesAndBoss(world: SpaceMarineWorld): void {
    let idx = 0;
    for (const e of world.enemies) {
      let sp = this.enemyPool[idx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.enemyScout, anchor: 0.5 });
        this.entityLayer.addChild(sp);
        this.enemyPool.push(sp);
      }
      idx++;
      sp.visible = true;
      sp.texture =
        e.type === "scout"
          ? this.textures.enemyScout
          : this.textures.enemyGunship;
      sp.position.set(e.x, e.y);
      sp.rotation = e.rot;
      sp.scale.set(e.type === "scout" ? 0.44 : 0.46);
      sp.tint = e.hitFlash > 0 ? 0xffffff : 0xffffff;
      sp.alpha = e.hitFlash > 0 ? 0.75 : 1;
    }
    for (let i = idx; i < this.enemyPool.length; i++) {
      this.enemyPool[i].visible = false;
    }

    const b = world.boss;
    if (b) {
      this.bossGlow.visible = true;
      this.bossGlow.position.set(b.x, b.y);
      this.bossGlow.scale.set(1.35 + Math.sin(this.timeAccum * 6) * 0.08);
      this.bossGlow.tint = 0xf43f5e;
      this.bossGlow.alpha = 0.35;

      this.bossSprite.visible = true;
      this.bossSprite.position.set(b.x, b.y);
      this.bossSprite.rotation = b.rot;
      this.bossSprite.scale.set(0.56);
      this.bossSprite.tint = b.hitFlash > 0 ? 0xfef08a : 0xffffff;

      if (b.shieldTimer > 0) {
        this.auraGfx.circle(b.x, b.y, 68).stroke({
          width: 3,
          color: 0x38bdf8,
          alpha: 0.7,
        });
      }
      if (
        b.teleWarnTimer > 0 &&
        b.teleTargetX !== null &&
        b.teleTargetY !== null
      ) {
        const pulse = 0.5 + 0.5 * Math.sin(this.timeAccum * 24);
        this.auraGfx.circle(b.teleTargetX, b.teleTargetY, 56).stroke({
          width: 3,
          color: 0xfde047,
          alpha: 0.35 + pulse * 0.55,
        });
      }
    } else {
      this.bossGlow.visible = false;
      this.bossSprite.visible = false;
    }
  }

  private renderBullets(
    world: SpaceMarineWorld,
    settings: SpaceMarineSettings,
  ): void {
    let idx = 0;
    const hc = settings.highContrastBullets;
    for (const b of world.bullets) {
      let sp = this.bulletPool[idx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.boltPlayer,
          anchor: 0.5,
          blendMode: "add",
        });
        this.entityLayer.addChild(sp);
        this.bulletPool.push(sp);
      }
      idx++;
      sp.visible = true;
      sp.texture = b.fromEnemy
        ? this.textures.boltEnemy
        : this.textures.boltPlayer;
      sp.position.set(b.x, b.y);
      const scale = (b.r * (b.fromEnemy && hc ? 4.4 : 3.6)) / 48;
      sp.scale.set(scale);
      sp.tint = b.fromEnemy ? (hc ? 0xfef08a : 0xffffff) : b.color;
      sp.alpha = Math.min(1, b.life / 12);
    }
    for (let i = idx; i < this.bulletPool.length; i++) {
      this.bulletPool[i].visible = false;
    }
  }

  private renderPowerups(world: SpaceMarineWorld): void {
    let idx = 0;
    for (const pu of world.powerups) {
      let sp = this.powerupPool[idx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.powerupOrb,
          anchor: 0.5,
          blendMode: "add",
        });
        this.entityLayer.addChild(sp);
        this.powerupPool.push(sp);
      }
      let lbl = this.powerupLabelPool[idx];
      if (!lbl) {
        lbl = new BitmapText({
          text: "",
          style: { fontFamily: "SpaceMarineHud", fontSize: 22 },
        });
        lbl.anchor.set(0.5);
        this.textLayer.addChild(lbl);
        this.powerupLabelPool.push(lbl);
      }
      idx++;

      const alpha = pu.life < 65 ? Math.max(0.25, pu.life / 65) : 1;
      const pulse = 1 + Math.sin(this.timeAccum * 6 + pu.id) * 0.1;

      sp.visible = true;
      sp.position.set(pu.x, pu.y);
      sp.scale.set(0.68 * pulse);
      sp.tint = pu.pu.color;
      sp.alpha = alpha;

      lbl.visible = true;
      if (lbl.text !== pu.pu.text) {
        lbl.text = pu.pu.text;
      }
      lbl.position.set(pu.x, pu.y);
      lbl.scale.set(0.52);
      lbl.alpha = alpha;
    }
    for (let i = idx; i < this.powerupPool.length; i++) {
      this.powerupPool[i].visible = false;
      this.powerupLabelPool[i].visible = false;
    }
  }

  private renderFx(world: SpaceMarineWorld): void {
    // Particles
    let pIdx = 0;
    for (const p of world.particles) {
      let sp = this.particlePool[pIdx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.starDot,
          anchor: 0.5,
          blendMode: "add",
        });
        this.fxLayer.addChild(sp);
        this.particlePool.push(sp);
      }
      pIdx++;
      const t = Math.max(0, p.life / p.maxLife);
      sp.visible = true;
      sp.position.set(p.x, p.y);
      sp.scale.set((p.size * 3.0 * (0.4 + t * 0.7)) / 32);
      sp.tint = p.color;
      sp.alpha = p.alpha * t;
    }
    for (let i = pIdx; i < this.particlePool.length; i++) {
      this.particlePool[i].visible = false;
    }

    // Debris shards
    let dIdx = 0;
    for (const d of world.debris) {
      let sp = this.debrisPool[dIdx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.debrisShard, anchor: 0.5 });
        this.fxLayer.addChild(sp);
        this.debrisPool.push(sp);
      }
      dIdx++;
      const t = Math.max(0, d.life / d.maxLife);
      sp.visible = true;
      sp.position.set(d.x, d.y);
      sp.rotation = d.rot;
      sp.scale.set(d.size / 14);
      sp.tint = d.color;
      sp.alpha = t * 0.85;
    }
    for (let i = dIdx; i < this.debrisPool.length; i++) {
      this.debrisPool[i].visible = false;
    }

    // Shockwave rings
    const fg = this.fxGfx;
    fg.clear();
    for (const s of world.shockwaves) {
      const t = s.life / s.maxLife;
      const r =
        s.startRadius + (s.endRadius - s.startRadius) * (1 - (1 - t) * (1 - t));
      fg.circle(s.x, s.y, r).stroke({
        width: Math.max(1.5, 5.5 * (1 - t)),
        color: s.color,
        alpha: (1 - t) * 0.88,
      });
    }

    // Floating callouts
    let cIdx = 0;
    for (const c of world.callouts) {
      let lbl = this.calloutPool[cIdx];
      if (!lbl) {
        lbl = new BitmapText({
          text: "",
          style: { fontFamily: "SpaceMarineHud", fontSize: 22 },
        });
        lbl.anchor.set(0.5);
        this.textLayer.addChild(lbl);
        this.calloutPool.push(lbl);
      }
      cIdx++;
      lbl.visible = true;
      if (lbl.text !== c.text) {
        lbl.text = c.text;
      }
      const t = c.life / c.maxLife;
      lbl.position.set(c.x, c.y);
      lbl.tint = c.color;
      lbl.alpha = t > 0.75 ? (1 - t) / 0.25 : Math.max(0, t / 0.75);
      lbl.scale.set(0.68 * c.scale);
    }
    for (let i = cIdx; i < this.calloutPool.length; i++) {
      this.calloutPool[i].visible = false;
    }
  }

  private renderOverlay(world: SpaceMarineWorld, sw: number, sh: number): void {
    const og = this.overlayGfx;
    og.clear();
    if (world.phase === "playing" && world.activePU.slow > 0) {
      og.rect(0, 0, sw, sh).stroke({
        width: 12,
        color: 0xa855f7,
        alpha: 0.35 + Math.sin(this.timeAccum * 6) * 0.12,
      });
    }
  }

  public destroy(): void {
    this.destroyed = true;
    try {
      this.textures?.destroy();
    } catch {
      // Ignore
    }
    try {
      this.app.destroy(
        { removeView: true, releaseGlobalResources: true },
        { children: true, texture: true, textureSource: true },
      );
    } catch {
      // Ignore
    }
  }
}
