import {
  Application,
  BitmapFont,
  BitmapText,
  Container,
  Graphics,
  Sprite,
} from "pixi.js";
import {
  ARENA_RADIUS,
  BOUNDARY_WARNING_DISTANCE,
} from "@/lib/starwyrm/constants";
import type { StarwyrmWorld } from "@/lib/starwyrm/simulation";
import {
  createStarwyrmTextures,
  type StarwyrmTextures,
} from "@/lib/starwyrm/textures";
import type { GameSettings, WormEntity } from "@/types/starwyrm";

interface BgStar {
  sprite: Sprite;
  baseX: number;
  baseY: number;
  parallax: number;
  twinklePhase: number;
  baseAlpha: number;
}

interface BgNebula {
  sprite: Sprite;
  baseX: number;
  baseY: number;
  parallax: number;
}

export class StarwyrmRenderer {
  public app: Application;
  private textures!: StarwyrmTextures;
  private hostElement: HTMLElement;
  private destroyed = false;

  private bgLayer = new Container();
  private worldContainer = new Container();
  private arenaLayer = new Container();
  private hazardLayer = new Container();
  private foodLayer = new Container();
  private wormGlowLayer = new Container();
  private wormLayer = new Container();
  private headLayer = new Container();
  private fxLayer = new Container();
  private worldTextLayer = new Container();
  private screenOverlayLayer = new Container();

  private arenaStaticGfx = new Graphics();
  private hazardGfx = new Graphics();
  private fxGfx = new Graphics();
  private headGfx = new Graphics();
  private overlayGfx = new Graphics();

  private bgStars: BgStar[] = [];
  private bgNebulas: BgNebula[] = [];

  private foodPool: Sprite[] = [];
  private eddyPool: Sprite[] = [];
  private wormSegPool: Sprite[] = [];
  private wormGlowPool: Sprite[] = [];
  private particlePool: Sprite[] = [];
  private labelPool: BitmapText[] = [];
  private calloutPool: BitmapText[] = [];
  private crownSprite!: Sprite;

  private timeAccum = 0;

  constructor(hostElement: HTMLElement) {
    this.hostElement = hostElement;
    this.app = new Application();
  }

  public async init(): Promise<void> {
    await this.app.init({
      resizeTo: this.hostElement,
      background: 0x050714,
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

    this.textures = createStarwyrmTextures();

    BitmapFont.install({
      name: "StarwyrmLabel",
      style: {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 22,
        fontWeight: "700",
        fill: 0xffffff,
        stroke: { color: 0x040715, width: 4 },
      },
    });

    this.setupBackground();
    this.setupArenaStatic();

    this.crownSprite = new Sprite({
      texture: this.textures.crownIcon,
      anchor: 0.5,
      visible: false,
    });

    this.worldContainer.addChild(
      this.arenaLayer,
      this.hazardLayer,
      this.foodLayer,
      this.wormGlowLayer,
      this.wormLayer,
      this.headLayer,
      this.fxLayer,
      this.worldTextLayer,
    );

    this.arenaLayer.addChild(this.arenaStaticGfx);
    this.hazardLayer.addChild(this.hazardGfx);
    this.headLayer.addChild(this.headGfx, this.crownSprite);
    this.fxLayer.addChild(this.fxGfx);
    this.screenOverlayLayer.addChild(this.overlayGfx);

    this.app.stage.addChild(
      this.bgLayer,
      this.worldContainer,
      this.screenOverlayLayer,
    );
  }

  private setupBackground(): void {
    const nebulaColors = [0x1e1b4b, 0x311042, 0x0c3454, 0x24134a, 0x0e2a47];
    for (let i = 0; i < 14; i++) {
      const sp = new Sprite({
        texture: this.textures.nebulaCloud,
        anchor: 0.5,
        tint: nebulaColors[i % nebulaColors.length],
        alpha: 0.34,
      });
      const scale = 3.2 + (i % 4) * 1.4;
      sp.scale.set(scale);
      sp.rotation = (i * 1.1) % (Math.PI * 2);
      this.bgLayer.addChild(sp);
      this.bgNebulas.push({
        sprite: sp,
        baseX: ((i * 593) % 3600) - 1800,
        baseY: ((i * 827) % 2400) - 1200,
        parallax: 0.14 + (i % 3) * 0.05,
      });
    }

    const starColors = [0xffffff, 0xbae6fd, 0xfde68a, 0xe9d5ff, 0xa5f3fc];
    for (let i = 0; i < 160; i++) {
      const sp = new Sprite({
        texture: this.textures.starDot,
        anchor: 0.5,
        tint: starColors[i % starColors.length],
      });
      const isFar = i < 100;
      const scale = isFar ? 0.16 + (i % 4) * 0.05 : 0.28 + (i % 5) * 0.07;
      sp.scale.set(scale);
      this.bgLayer.addChild(sp);
      this.bgStars.push({
        sprite: sp,
        baseX: ((i * 733) % 3200) - 1600,
        baseY: ((i * 491) % 2200) - 1100,
        parallax: isFar ? 0.18 : 0.38,
        twinklePhase: i * 0.7,
        baseAlpha: isFar ? 0.35 + (i % 4) * 0.1 : 0.55 + (i % 3) * 0.12,
      });
    }
  }

  private setupArenaStatic(): void {
    const g = this.arenaStaticGfx;
    g.clear();

    // Subtle cosmic sector rings for readable lanes & speed perception
    const laneRadii = [520, 1040, 1560, 2000];
    for (let i = 0; i < laneRadii.length; i++) {
      g.circle(0, 0, laneRadii[i]).stroke({
        width: 2,
        color: i === laneRadii.length - 1 ? 0x38bdf8 : 0x312e81,
        alpha: i === laneRadii.length - 1 ? 0.18 : 0.25,
      });
    }

    // 12 radial star-chart spokes
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.moveTo(Math.cos(a) * 260, Math.sin(a) * 260)
        .lineTo(
          Math.cos(a) * (ARENA_RADIUS - 20),
          Math.sin(a) * (ARENA_RADIUS - 20),
        )
        .stroke({ width: 1.5, color: 0x312e81, alpha: 0.22 });
    }

    // Outer Plasma Containment Boundary
    g.circle(0, 0, ARENA_RADIUS + 26).stroke({
      width: 52,
      color: 0x190518,
      alpha: 0.78,
    });
    g.circle(0, 0, ARENA_RADIUS).stroke({
      width: 10,
      color: 0xf43f5e,
      alpha: 0.85,
    });
    g.circle(0, 0, ARENA_RADIUS - 14).stroke({
      width: 2.5,
      color: 0xfda4af,
      alpha: 0.5,
    });
  }

  public screenToWorld(
    screenX: number,
    screenY: number,
    world: StarwyrmWorld,
  ): { x: number; y: number } {
    const sw = this.app.screen.width || 1280;
    const sh = this.app.screen.height || 720;
    const zoom = world.cameraZoom;
    return {
      x: world.cameraX + (screenX - sw * 0.5) / zoom,
      y: world.cameraY + (screenY - sh * 0.5) / zoom,
    };
  }

  public render(
    world: StarwyrmWorld,
    settings: GameSettings,
    dt: number,
  ): void {
    if (this.destroyed || !this.app.renderer) return;
    this.timeAccum += dt;

    const sw = this.app.screen.width || 1280;
    const sh = this.app.screen.height || 720;

    // Camera + Screen Shake
    const shakeMag = world.shakeAmount * 18;
    const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    this.worldContainer.scale.set(world.cameraZoom);
    this.worldContainer.position.set(
      sw * 0.5 - world.cameraX * world.cameraZoom + shakeX,
      sh * 0.5 - world.cameraY * world.cameraZoom + shakeY,
    );

    this.renderParallaxBackground(world, sw, sh);
    this.renderHazards(world, settings);
    this.renderFoods(world);
    this.renderWorms(world);
    this.renderFx(world);
    this.renderScreenOverlay(world, sw, sh);
  }

  private renderParallaxBackground(
    world: StarwyrmWorld,
    sw: number,
    sh: number,
  ): void {
    const wrapW = Math.max(2400, sw * 1.8);
    const wrapH = Math.max(1600, sh * 1.8);

    for (const n of this.bgNebulas) {
      let x = (n.baseX - world.cameraX * n.parallax) % wrapW;
      let y = (n.baseY - world.cameraY * n.parallax) % wrapH;
      if (x < -wrapW * 0.5) x += wrapW;
      if (x > wrapW * 0.5) x -= wrapW;
      if (y < -wrapH * 0.5) y += wrapH;
      if (y > wrapH * 0.5) y -= wrapH;
      n.sprite.position.set(sw * 0.5 + x, sh * 0.5 + y);
    }

    for (const s of this.bgStars) {
      let x = (s.baseX - world.cameraX * s.parallax) % wrapW;
      let y = (s.baseY - world.cameraY * s.parallax) % wrapH;
      if (x < -wrapW * 0.5) x += wrapW;
      if (x > wrapW * 0.5) x -= wrapW;
      if (y < -wrapH * 0.5) y += wrapH;
      if (y > wrapH * 0.5) y -= wrapH;
      s.sprite.position.set(sw * 0.5 + x, sh * 0.5 + y);
      s.sprite.alpha =
        s.baseAlpha + Math.sin(this.timeAccum * 2.4 + s.twinklePhase) * 0.18;
    }
  }

  private renderHazards(world: StarwyrmWorld, settings: GameSettings): void {
    const g = this.hazardGfx;
    g.clear();
    const hc = settings.highContrastHazards;

    // Black-hole eddies
    let eddyIdx = 0;
    for (const e of world.eddies) {
      let sp = this.eddyPool[eddyIdx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.eddyVortex, anchor: 0.5 });
        this.hazardLayer.addChild(sp);
        this.eddyPool.push(sp);
      }
      eddyIdx++;
      sp.visible = true;
      sp.position.set(e.x, e.y);
      sp.rotation = e.rotation;
      const scale = (e.pullRadius * 2) / 256;
      const fadeIn = Math.min(1, e.life / 1.0);
      const fadeOut = Math.min(1, (e.maxLife - e.life) / 1.2);
      sp.alpha = Math.min(fadeIn, fadeOut) * (hc ? 0.98 : 0.85);
      sp.scale.set(scale);

      g.circle(e.x, e.y, e.pullRadius).stroke({
        width: hc ? 3 : 2,
        color: hc ? 0xe879f9 : 0xa855f7,
        alpha: sp.alpha * 0.42,
      });
      g.circle(e.x, e.y, e.coreRadius).stroke({
        width: hc ? 3.5 : 2.5,
        color: 0xf43f5e,
        alpha: sp.alpha * 0.85,
      });
    }
    for (let i = eddyIdx; i < this.eddyPool.length; i++) {
      this.eddyPool[i].visible = false;
    }

    // Solar Flares (telegraph corridor -> white-hot beam)
    for (const fl of world.flares) {
      const dx = fl.x2 - fl.x1;
      const dy = fl.y2 - fl.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      if (fl.state === "telegraph") {
        const progress = 1 - fl.timer / fl.telegraphDuration;
        const pulse = 0.45 + Math.sin(this.timeAccum * 18) * 0.25;
        const hw = fl.halfWidth;
        const innerW = hw * progress;

        // Outer warning corridor
        g.poly([
          fl.x1 + nx * hw,
          fl.y1 + ny * hw,
          fl.x2 + nx * hw,
          fl.y2 + ny * hw,
          fl.x2 - nx * hw,
          fl.y2 - ny * hw,
          fl.x1 - nx * hw,
          fl.y1 - ny * hw,
        ]).fill({
          color: hc ? 0xfacc15 : 0xf59e0b,
          alpha: 0.14 + pulse * 0.08,
        });

        // Border warning rails
        g.moveTo(fl.x1 + nx * hw, fl.y1 + ny * hw)
          .lineTo(fl.x2 + nx * hw, fl.y2 + ny * hw)
          .stroke({ width: hc ? 3.5 : 2.5, color: 0xfde047, alpha: 0.78 });
        g.moveTo(fl.x1 - nx * hw, fl.y1 - ny * hw)
          .lineTo(fl.x2 - nx * hw, fl.y2 - ny * hw)
          .stroke({ width: hc ? 3.5 : 2.5, color: 0xfde047, alpha: 0.78 });

        // Charging inner core
        g.poly([
          fl.x1 + nx * innerW,
          fl.y1 + ny * innerW,
          fl.x2 + nx * innerW,
          fl.y2 + ny * innerW,
          fl.x2 - nx * innerW,
          fl.y2 - ny * innerW,
          fl.x1 - nx * innerW,
          fl.y1 - ny * innerW,
        ]).fill({ color: 0xffedd5, alpha: 0.22 + progress * 0.28 });
      } else {
        const alpha =
          fl.state === "fading" ? Math.max(0, fl.timer / fl.fadeDuration) : 1;
        const hw = fl.halfWidth * (0.95 + Math.sin(this.timeAccum * 40) * 0.06);
        const coreW = hw * 0.48;

        // Outer plasma sheath
        g.poly([
          fl.x1 + nx * hw,
          fl.y1 + ny * hw,
          fl.x2 + nx * hw,
          fl.y2 + ny * hw,
          fl.x2 - nx * hw,
          fl.y2 - ny * hw,
          fl.x1 - nx * hw,
          fl.y1 - ny * hw,
        ]).fill({ color: 0xf43f5e, alpha: alpha * 0.78 });

        // White-hot center beam
        g.poly([
          fl.x1 + nx * coreW,
          fl.y1 + ny * coreW,
          fl.x2 + nx * coreW,
          fl.y2 + ny * coreW,
          fl.x2 - nx * coreW,
          fl.y2 - ny * coreW,
          fl.x1 - nx * coreW,
          fl.y1 - ny * coreW,
        ]).fill({ color: 0xfffbeb, alpha: alpha * 0.94 });
      }
    }

    // Void Mines warning rings
    for (const m of world.mines) {
      if (m.detonatedTimer > 0) continue;
      const armed = m.armTimer >= 0;
      const pulse = 0.5 + Math.sin(m.pulsePhase) * 0.5;

      g.circle(m.x, m.y, m.triggerRadius).stroke({
        width: armed ? 3 : hc ? 2.5 : 1.5,
        color: armed ? 0xff2a55 : hc ? 0xfb7185 : 0xf43f5e,
        alpha: armed ? 0.85 : 0.24 + pulse * 0.14,
      });

      if (armed) {
        const charge = 1 - m.armTimer / m.armDuration;
        g.circle(m.x, m.y, m.blastRadius * charge).fill({
          color: 0xff2a55,
          alpha: 0.22 + charge * 0.22,
        });
        g.circle(m.x, m.y, m.blastRadius).stroke({
          width: 2.5,
          color: 0xfef08a,
          alpha: 0.85,
        });
      }
    }
  }

  private renderFoods(world: StarwyrmWorld): void {
    let idx = 0;

    // Render mines into food/object sprite pool too for clean batching
    for (const m of world.mines) {
      if (m.detonatedTimer > 0) continue;
      const sp = this.acquireFoodSprite(idx++);
      sp.texture = this.textures.mineBody;
      sp.position.set(m.x, m.y);
      sp.rotation = m.pulsePhase * 0.25;
      const s = ((m.coreRadius * 2.55) / 128) * (m.armTimer >= 0 ? 1.15 : 1);
      sp.scale.set(s);
      sp.tint = 0xffffff;
      sp.alpha = 1;
      sp.blendMode = "normal";
    }

    for (const f of world.foods) {
      const sp = this.acquireFoodSprite(idx++);
      const pulse = 1 + Math.sin(f.pulsePhase) * 0.1;

      if (f.kind === "mote") {
        sp.texture = this.textures.moteOrb;
        sp.scale.set(((f.radius * 2.8) / 64) * pulse);
        sp.tint = f.color;
        sp.rotation = 0;
        sp.alpha = 0.95;
        sp.blendMode = "add";
      } else if (f.kind === "hyperMote") {
        sp.texture = this.textures.hyperStar;
        sp.scale.set(((f.radius * 3.1) / 96) * pulse);
        sp.tint = 0xffffff;
        sp.rotation = f.rotation;
        sp.alpha = 1;
        sp.blendMode = "add";
      } else if (f.kind === "comet") {
        sp.texture = this.textures.cometCore;
        sp.scale.set((f.radius * 3.6) / 96);
        sp.tint = 0xffffff;
        sp.rotation = Math.atan2(f.vy, f.vx);
        sp.alpha = 1;
        sp.blendMode = "add";
      } else if (f.kind === "asteroidSmall") {
        sp.texture = this.textures.asteroidSmall;
        sp.scale.set((f.radius * 2.65) / 96);
        sp.tint = 0xffffff;
        sp.rotation = f.rotation;
        sp.alpha = 1;
        sp.blendMode = "normal";
      } else if (f.kind === "asteroidLarge") {
        sp.texture = this.textures.asteroidLarge;
        sp.scale.set((f.radius * 2.5) / 128);
        sp.tint = 0xffffff;
        sp.rotation = f.rotation;
        sp.alpha = 1;
        sp.blendMode = "normal";
      } else if (f.kind === "moon") {
        sp.texture = this.textures.moonOrb;
        sp.scale.set(
          ((f.radius * 2.75) / 160) * (1 + Math.sin(f.pulsePhase * 0.5) * 0.04),
        );
        sp.tint = 0xffffff;
        sp.rotation = f.rotation * 0.2;
        sp.alpha = 1;
        sp.blendMode = "normal";
      } else {
        sp.texture = this.textures.bountyPearl;
        sp.scale.set(((f.radius * 2.9) / 64) * pulse);
        sp.tint = 0xffffff;
        sp.rotation = 0;
        sp.alpha = f.ttl > 0 && f.ttl < 4 ? Math.max(0.25, f.ttl / 4) : 1;
        sp.blendMode = "add";
      }

      sp.position.set(f.x, f.y);
    }

    for (let i = idx; i < this.foodPool.length; i++) {
      this.foodPool[i].visible = false;
    }
  }

  private renderWorms(world: StarwyrmWorld): void {
    let segIdx = 0;
    let glowIdx = 0;
    let labelIdx = 0;

    const headG = this.headGfx;
    headG.clear();
    this.crownSprite.visible = false;

    const player = world.getPlayer();

    // Draw rivals first, player on top
    const ordered = [...world.worms].sort((a, b) =>
      a.isPlayer === b.isPlayer ? a.mass - b.mass : a.isPlayer ? 1 : -1,
    );

    for (const w of ordered) {
      if (!w.alive) continue;

      const shieldAlpha =
        w.spawnShield > 0 ? 0.55 + Math.sin(this.timeAccum * 24) * 0.35 : 1;
      const severAlpha =
        w.severInvuln > 0 ? 0.65 + Math.sin(this.timeAccum * 28) * 0.3 : 1;
      const bodyAlpha = Math.min(shieldAlpha, severAlpha);

      // Head outer glow
      const headGlow = this.acquireGlowSprite(glowIdx++);
      headGlow.position.set(w.x, w.y);
      headGlow.tint = w.boosting ? w.accentColor : w.glowColor;
      headGlow.scale.set((w.headRadius * (w.boosting ? 5.2 : 3.8)) / 128);
      headGlow.alpha = (w.boosting ? 0.55 : 0.32) * bodyAlpha;

      // Draw segments back-to-front so head overlaps naturally
      for (let i = w.segments.length - 1; i >= 0; i--) {
        const seg = w.segments[i];
        const sp = this.acquireWormSegSprite(segIdx++);
        sp.position.set(seg.x, seg.y);
        sp.scale.set((seg.radius * 2.28) / 128);
        sp.alpha = bodyAlpha;

        if (i === 0) {
          sp.tint = w.headColor;
        } else if (i % 4 === 0) {
          sp.tint = w.accentColor;
        } else if (i % 2 === 0) {
          sp.tint = w.primaryColor;
        } else {
          sp.tint = w.secondaryColor;
        }
      }

      // Draw head details (mandibles, eyes, prey/threat ring, spawn shield)
      this.drawWormHeadDetails(headG, w, player);

      // Crown above current top scorer
      if (world.crownOwnerId === w.id) {
        this.crownSprite.visible = true;
        const bob = Math.sin(this.timeAccum * 5) * 4;
        this.crownSprite.position.set(w.x, w.y - w.headRadius - 22 + bob);
        const crownScale = Math.max(
          0.45,
          Math.min(0.8, (w.headRadius * 1.4) / 48),
        );
        this.crownSprite.scale.set(crownScale);
      }

      // Rival length/threat badge
      if (!w.isPlayer) {
        const lbl = this.acquireLabel(labelIdx++);
        const isDanger = Boolean(player?.alive && w.length >= player.length);
        const text = `${w.name} • ${w.length}${isDanger ? " ⚠" : ""}`;
        if (lbl.text !== text) {
          lbl.text = text;
        }
        lbl.tint = isDanger ? 0xfda4af : 0x86efac;
        lbl.position.set(
          w.x,
          w.y - w.headRadius - (world.crownOwnerId === w.id ? 48 : 22),
        );
        lbl.scale.set(0.65);
      }
    }

    for (let i = segIdx; i < this.wormSegPool.length; i++) {
      this.wormSegPool[i].visible = false;
    }
    for (let i = glowIdx; i < this.wormGlowPool.length; i++) {
      this.wormGlowPool[i].visible = false;
    }
    for (let i = labelIdx; i < this.labelPool.length; i++) {
      this.labelPool[i].visible = false;
    }
  }

  private drawWormHeadDetails(
    g: Graphics,
    w: WormEntity,
    player: WormEntity | undefined,
  ): void {
    const r = w.headRadius;
    const cos = Math.cos(w.angle);
    const sin = Math.sin(w.angle);
    const px = -sin;
    const py = cos;

    // Spawn shield halo
    if (w.spawnShield > 0) {
      g.circle(w.x, w.y, r + 10).stroke({
        width: 2.5,
        color: 0x67e8f9,
        alpha: 0.72,
      });
    }

    // Prey vs Danger indicator ring on rivals
    if (!w.isPlayer && player && player.alive) {
      const isPrey = w.length < player.length;
      const dSq = (w.x - player.x) ** 2 + (w.y - player.y) ** 2;
      if (dSq < 560 * 560) {
        g.circle(w.x, w.y, r + 6).stroke({
          width: 2,
          color: isPrey ? 0x34d399 : 0xf43f5e,
          alpha: isPrey ? 0.55 : 0.45,
        });
      }
    }

    // Mandibles / antennae
    const flare = 0.34 + w.mouthOpen * 0.42 + (w.boosting ? 0.2 : 0);
    for (const side of [-1, 1]) {
      const baseAngle = w.angle + side * flare;
      const tipAngle = w.angle + side * (flare * 0.45);
      const bx = w.x + Math.cos(baseAngle) * (r * 0.75);
      const by = w.y + Math.sin(baseAngle) * (r * 0.75);
      const tx = w.x + Math.cos(tipAngle) * (r * 1.38);
      const ty = w.y + Math.sin(tipAngle) * (r * 1.38);
      g.moveTo(bx, by)
        .lineTo(tx, ty)
        .stroke({
          width: Math.max(2, r * 0.16),
          color: w.accentColor,
          cap: "round",
        });
    }

    // Expressive glossy eyes
    const eyeForward = r * 0.34;
    const eyeSpread = r * 0.42;
    const eyeR = Math.max(3.4, r * 0.25);
    const lookDx = Math.cos(w.targetAngle) * (eyeR * 0.32);
    const lookDy = Math.sin(w.targetAngle) * (eyeR * 0.32);

    for (const side of [-1, 1]) {
      const ex = w.x + cos * eyeForward + px * eyeSpread * side;
      const ey = w.y + sin * eyeForward + py * eyeSpread * side;
      g.circle(ex, ey, eyeR).fill(0xffffff);
      g.circle(ex + lookDx, ey + lookDy, eyeR * 0.58).fill(w.eyeColor);
      g.circle(ex - eyeR * 0.25, ey - eyeR * 0.25, eyeR * 0.22).fill(0xffffff);
    }
  }

  private renderFx(world: StarwyrmWorld): void {
    // Particles
    let pIdx = 0;
    for (const p of world.particles) {
      const sp = this.acquireParticleSprite(pIdx++);
      sp.position.set(p.x, p.y);
      const t = 1 - p.life / p.maxLife;
      sp.scale.set((p.size * 2.8 * (0.4 + t * 0.8)) / 32);
      sp.tint = p.color;
      sp.alpha = p.alpha * t;
      sp.blendMode = p.additive ? "add" : "normal";
    }
    for (let i = pIdx; i < this.particlePool.length; i++) {
      this.particlePool[i].visible = false;
    }

    // Shockwaves
    const fg = this.fxGfx;
    fg.clear();
    for (const s of world.shockwaves) {
      const t = s.life / s.maxLife;
      const r =
        s.startRadius + (s.endRadius - s.startRadius) * (1 - (1 - t) * (1 - t));
      fg.circle(s.x, s.y, r).stroke({
        width: Math.max(1.5, 6 * (1 - t)),
        color: s.color,
        alpha: (1 - t) * 0.85,
      });
    }

    // Floating callouts
    let cIdx = 0;
    for (const c of world.callouts) {
      const lbl = this.acquireCallout(cIdx++);
      if (lbl.text !== c.text) {
        lbl.text = c.text;
      }
      const t = c.life / c.maxLife;
      lbl.position.set(c.x, c.y);
      lbl.tint = Number.parseInt(c.color.replace("#", ""), 16) || 0xffffff;
      lbl.alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
      lbl.scale.set(0.85 * c.scale);
    }
    for (let i = cIdx; i < this.calloutPool.length; i++) {
      this.calloutPool[i].visible = false;
    }
  }

  private renderScreenOverlay(
    world: StarwyrmWorld,
    sw: number,
    sh: number,
  ): void {
    const og = this.overlayGfx;
    og.clear();

    const player = world.getPlayer();
    if (!player || !player.alive || world.phase !== "playing") return;

    // Boundary edge vignette pulse when close to wall
    const distEdge = ARENA_RADIUS - Math.hypot(player.x, player.y);
    if (distEdge < BOUNDARY_WARNING_DISTANCE) {
      const warn =
        (1 - distEdge / BOUNDARY_WARNING_DISTANCE) *
        (0.45 + Math.sin(this.timeAccum * 12) * 0.2);
      og.rect(0, 0, sw, sh).stroke({
        width: 14,
        color: 0xf43f5e,
        alpha: Math.max(0.15, warn),
      });
    }

    // Off-screen Crown Leader directional pointer
    const crownOwner = world.worms.find(
      (w) => w.id === world.crownOwnerId && w.alive,
    );
    if (crownOwner && !crownOwner.isPlayer) {
      const sx = sw * 0.5 + (crownOwner.x - world.cameraX) * world.cameraZoom;
      const sy = sh * 0.5 + (crownOwner.y - world.cameraY) * world.cameraZoom;
      if (sx < 30 || sx > sw - 30 || sy < 30 || sy > sh - 30) {
        const ang = Math.atan2(sy - sh * 0.5, sx - sw * 0.5);
        const pad = 54;
        const px = Math.max(
          pad,
          Math.min(sw - pad, sw * 0.5 + Math.cos(ang) * (sw * 0.42)),
        );
        const py = Math.max(
          pad,
          Math.min(sh - pad, sh * 0.5 + Math.sin(ang) * (sh * 0.4)),
        );
        const tipX = px + Math.cos(ang) * 14;
        const tipY = py + Math.sin(ang) * 14;
        const leftX = px + Math.cos(ang + 2.4) * 11;
        const leftY = py + Math.sin(ang + 2.4) * 11;
        const rightX = px + Math.cos(ang - 2.4) * 11;
        const rightY = py + Math.sin(ang - 2.4) * 11;

        og.poly([tipX, tipY, leftX, leftY, rightX, rightY])
          .fill(0xfacc15)
          .stroke({ width: 2, color: 0xffffff });
      }
    }
  }

  private acquireFoodSprite(idx: number): Sprite {
    let sp = this.foodPool[idx];
    if (!sp) {
      sp = new Sprite({ texture: this.textures.moteOrb, anchor: 0.5 });
      this.foodLayer.addChild(sp);
      this.foodPool.push(sp);
    }
    sp.visible = true;
    return sp;
  }

  private acquireWormSegSprite(idx: number): Sprite {
    let sp = this.wormSegPool[idx];
    if (!sp) {
      sp = new Sprite({ texture: this.textures.segmentOrb, anchor: 0.5 });
      this.wormLayer.addChild(sp);
      this.wormSegPool.push(sp);
    }
    sp.visible = true;
    return sp;
  }

  private acquireGlowSprite(idx: number): Sprite {
    let sp = this.wormGlowPool[idx];
    if (!sp) {
      sp = new Sprite({
        texture: this.textures.glowSoft,
        anchor: 0.5,
        blendMode: "add",
      });
      this.wormGlowLayer.addChild(sp);
      this.wormGlowPool.push(sp);
    }
    sp.visible = true;
    return sp;
  }

  private acquireParticleSprite(idx: number): Sprite {
    let sp = this.particlePool[idx];
    if (!sp) {
      sp = new Sprite({ texture: this.textures.starDot, anchor: 0.5 });
      this.fxLayer.addChild(sp);
      this.particlePool.push(sp);
    }
    sp.visible = true;
    return sp;
  }

  private acquireLabel(idx: number): BitmapText {
    let lbl = this.labelPool[idx];
    if (!lbl) {
      lbl = new BitmapText({
        text: "",
        style: { fontFamily: "StarwyrmLabel", fontSize: 22 },
      });
      lbl.anchor.set(0.5);
      this.worldTextLayer.addChild(lbl);
      this.labelPool.push(lbl);
    }
    lbl.visible = true;
    return lbl;
  }

  private acquireCallout(idx: number): BitmapText {
    let lbl = this.calloutPool[idx];
    if (!lbl) {
      lbl = new BitmapText({
        text: "",
        style: { fontFamily: "StarwyrmLabel", fontSize: 22 },
      });
      lbl.anchor.set(0.5);
      this.worldTextLayer.addChild(lbl);
      this.calloutPool.push(lbl);
    }
    lbl.visible = true;
    return lbl;
  }

  public destroy(): void {
    this.destroyed = true;
    try {
      this.textures?.destroy();
    } catch {
      // Ignore if init wasn't completed
    }
    try {
      this.app.destroy(
        { removeView: true, releaseGlobalResources: true },
        { children: true, texture: true, textureSource: true },
      );
    } catch {
      // Ignore if init wasn't completed
    }
  }
}
