import {
  Application,
  BitmapFont,
  BitmapText,
  Container,
  Graphics,
  Sprite,
} from "pixi.js";
import { GARDENS, POWERUP_INFO, PS_H, PS_W } from "@/lib/petal-storm/constants";
import type { PetalstormWorld } from "@/lib/petal-storm/simulation";
import {
  createPetalstormTextures,
  type PetalstormTextures,
} from "@/lib/petal-storm/textures";
import type { GardenId, PetalSettings } from "@/types/petal-storm";

interface BgStar {
  sprite: Sprite;
  nx: number;
  ny: number;
  speed: number;
  twinklePhase: number;
  baseAlpha: number;
}

interface BgNebula {
  sprite: Sprite;
  nx: number;
  ny: number;
  speed: number;
  slot: number;
}

export class PetalstormRenderer {
  public app: Application;
  private textures!: PetalstormTextures;
  private hostElement: HTMLElement;
  private destroyed = false;

  private bgLayer = new Container();
  private worldLayer = new Container();
  private frameLayer = new Container();
  private hazardLayer = new Container();
  private entityLayer = new Container();
  private bulletLayer = new Container();
  private fxLayer = new Container();
  private textLayer = new Container();
  private overlayLayer = new Container();

  private frameGfx = new Graphics();
  private hazardGfx = new Graphics();
  private shipGfx = new Graphics();
  private fxGfx = new Graphics();
  private overlayGfx = new Graphics();

  private bgStars: BgStar[] = [];
  private bgNebulas: BgNebula[] = [];
  private currentGardenBg: GardenId = 1;

  private shipGlow!: Sprite;
  private shipSprite!: Sprite;
  private lanceSprite!: Sprite;
  private shieldSprite!: Sprite;
  private droneSprites: Sprite[] = [];

  private guardianGlow!: Sprite;
  private guardianCore!: Sprite;
  private guardianWingPool: Sprite[] = [];
  private weakPointPool: Sprite[] = [];

  private eddyPool: Sprite[] = [];
  private minePool: Sprite[] = [];
  private enemyPool: Sprite[] = [];
  private pearlPool: Sprite[] = [];
  private pickupPool: Sprite[] = [];
  private pickupLabelPool: BitmapText[] = [];
  private bulletPool: Sprite[] = [];
  private particlePool: Sprite[] = [];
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
      background: GARDENS[1].bgColor,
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

    this.textures = createPetalstormTextures();

    BitmapFont.install({
      name: "PetalstormHud",
      style: {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 22,
        fontWeight: "800",
        fill: 0xffffff,
        stroke: { color: 0x040714, width: 4 },
      },
    });

    this.setupBackground();
    this.setupPlayfieldFrame();

    this.shipGlow = new Sprite({
      texture: this.textures.glowSoft,
      anchor: 0.5,
      blendMode: "add",
    });
    this.shieldSprite = new Sprite({
      texture: this.textures.shieldMandala,
      anchor: 0.5,
      blendMode: "add",
      visible: false,
    });
    this.shipSprite = new Sprite({
      texture: this.textures.pearlShip,
      anchor: 0.5,
    });
    this.lanceSprite = new Sprite({
      texture: this.textures.lanceProngs,
      anchor: 0.5,
      visible: false,
    });
    for (let i = 0; i < 3; i++) {
      const dr = new Sprite({
        texture: this.textures.bloomDrone,
        anchor: 0.5,
        visible: false,
      });
      this.droneSprites.push(dr);
    }

    this.guardianGlow = new Sprite({
      texture: this.textures.glowSoft,
      anchor: 0.5,
      blendMode: "add",
      visible: false,
    });
    this.guardianCore = new Sprite({
      texture: this.textures.guardianBody,
      anchor: 0.5,
      visible: false,
    });

    this.frameLayer.addChild(this.frameGfx);
    this.hazardLayer.addChild(this.hazardGfx);
    this.entityLayer.addChild(
      this.guardianGlow,
      this.guardianCore,
      this.shipGlow,
      this.shieldSprite,
      this.shipSprite,
      this.lanceSprite,
      ...this.droneSprites,
      this.shipGfx,
    );
    this.fxLayer.addChild(this.fxGfx);
    this.overlayLayer.addChild(this.overlayGfx);

    this.worldLayer.addChild(
      this.frameLayer,
      this.hazardLayer,
      this.entityLayer,
      this.bulletLayer,
      this.fxLayer,
      this.textLayer,
    );
    this.app.stage.addChild(this.bgLayer, this.worldLayer, this.overlayLayer);
  }

  private setupBackground(): void {
    const nebCols = GARDENS[1].nebulaColors;
    for (let i = 0; i < 12; i++) {
      const sp = new Sprite({
        texture: this.textures.nebulaCloud,
        anchor: 0.5,
        tint: nebCols[i % nebCols.length],
        alpha: 0.38,
      });
      sp.scale.set(2.9 + (i % 4) * 1.15);
      sp.rotation = (i * 0.85) % (Math.PI * 2);
      this.bgLayer.addChild(sp);
      this.bgNebulas.push({
        sprite: sp,
        nx: ((i * 37) % 100) / 100,
        ny: ((i * 53) % 100) / 100,
        speed: 14 + (i % 3) * 7,
        slot: i % 3,
      });
    }

    const starCols = [0xffffff, 0xe0f2fe, 0xfde68a, 0xf5d0fe, 0x99f6e4];
    for (let i = 0; i < 140; i++) {
      const sp = new Sprite({
        texture: this.textures.starDot,
        anchor: 0.5,
        tint: starCols[i % starCols.length],
      });
      const isFar = i < 90;
      sp.scale.set(isFar ? 0.14 + (i % 4) * 0.04 : 0.25 + (i % 4) * 0.06);
      this.bgLayer.addChild(sp);
      this.bgStars.push({
        sprite: sp,
        nx: ((i * 73) % 1000) / 1000,
        ny: ((i * 419) % 1000) / 1000,
        speed: isFar ? 18 : 42,
        twinklePhase: i * 0.8,
        baseAlpha: isFar ? 0.35 + (i % 4) * 0.1 : 0.55 + (i % 3) * 0.12,
      });
    }
  }

  private setupPlayfieldFrame(): void {
    const g = this.frameGfx;
    g.clear();
    const accent = GARDENS[this.currentGardenBg].accentColor;
    g.roundRect(0, 0, PS_W, PS_H, 18).stroke({
      width: 2.5,
      color: accent,
      alpha: 0.35,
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
    world: PetalstormWorld,
    settings: PetalSettings,
    dt: number,
  ): void {
    if (this.destroyed || !this.app.renderer) return;
    this.timeAccum += dt;

    if (this.currentGardenBg !== world.gardenId) {
      this.currentGardenBg = world.gardenId;
      const gDef = GARDENS[world.gardenId];
      this.app.renderer.background.color = gDef.bgColor;
      for (const n of this.bgNebulas) {
        n.sprite.tint = gDef.nebulaColors[n.slot];
      }
      this.setupPlayfieldFrame();
    }

    const sw = this.app.screen.width || PS_W;
    const sh = this.app.screen.height || PS_H;
    const padX = sw < 680 ? 6 : 20;
    const padY = sw < 680 ? 6 : 16;
    const scale = Math.min((sw - padX * 2) / PS_W, (sh - padY * 2) / PS_H);
    this.playScale = Math.max(0.25, scale);
    this.playOffX = (sw - PS_W * this.playScale) * 0.5;
    this.playOffY = (sh - PS_H * this.playScale) * 0.5;

    const shakeMag = world.shakeAmount * 14;
    const sx = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const sy = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    this.worldLayer.scale.set(this.playScale);
    this.worldLayer.position.set(this.playOffX + sx, this.playOffY + sy);

    this.renderBackground(world, sw, sh, dt);
    this.renderHazards(world);
    this.renderPlayer(world);
    this.renderEnemiesAndGuardian(world);
    this.renderPearlsAndPickups(world);
    this.renderBullets(world, settings);
    this.renderFx(world);
    this.renderOverlay(world, sw, sh);
  }

  private renderBackground(
    world: PetalstormWorld,
    sw: number,
    sh: number,
    dt: number,
  ): void {
    const slowMult = world.player.slowTimeActive ? 0.35 : 1;
    for (const n of this.bgNebulas) {
      n.ny = (n.ny + (n.speed * slowMult * dt) / Math.max(400, sh)) % 1.25;
      n.sprite.position.set(n.nx * sw, (n.ny - 0.12) * sh);
    }
    for (const s of this.bgStars) {
      s.ny = (s.ny + (s.speed * slowMult * dt) / Math.max(400, sh)) % 1;
      s.sprite.position.set(s.nx * sw, s.ny * sh);
      s.sprite.alpha =
        s.baseAlpha + Math.sin(this.timeAccum * 2.4 + s.twinklePhase) * 0.18;
    }
  }

  private renderHazards(world: PetalstormWorld): void {
    const hg = this.hazardGfx;
    hg.clear();

    let eddyIdx = 0;
    let mineIdx = 0;

    for (const h of world.hazards) {
      if (h.kind === "chronoEddy") {
        let sp = this.eddyPool[eddyIdx];
        if (!sp) {
          sp = new Sprite({
            texture: this.textures.chronoEddy,
            anchor: 0.5,
            blendMode: "add",
          });
          this.hazardLayer.addChild(sp);
          this.eddyPool.push(sp);
        }
        eddyIdx++;
        sp.visible = true;
        sp.position.set(h.x, h.y);
        sp.rotation = h.rotation;
        sp.scale.set((h.r * 2.1) / 192);
        sp.alpha = Math.min(1, h.timer / 1.0) * 0.85;
        hg.circle(h.x, h.y, h.r).stroke({
          width: 2,
          color: 0xc4b5fd,
          alpha: sp.alpha * 0.4,
        });
      } else if (h.kind === "sporeMine") {
        let sp = this.minePool[mineIdx];
        if (!sp) {
          sp = new Sprite({ texture: this.textures.sporeMine, anchor: 0.5 });
          this.hazardLayer.addChild(sp);
          this.minePool.push(sp);
        }
        mineIdx++;
        sp.visible = true;
        sp.position.set(h.x, h.y);
        sp.rotation = h.rotation * 0.7;
        const charge = 1 - h.timer / h.maxTimer;
        sp.scale.set(0.55 + charge * 0.25);

        hg.circle(h.x, h.y, 26 + charge * 36).stroke({
          width: 2.5,
          color: 0x5eead4,
          alpha: 0.35 + charge * 0.5,
        });
      } else if (h.kind === "vineBeam") {
        const dx = h.x2 - h.x;
        const dy = h.y2 - h.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        if (h.state === "telegraph") {
          const prog = 1 - h.timer / h.maxTimer;
          const hw = h.r;
          hg.poly([
            h.x + nx * hw,
            h.y + ny * hw,
            h.x2 + nx * hw,
            h.y2 + ny * hw,
            h.x2 - nx * hw,
            h.y2 - ny * hw,
            h.x - nx * hw,
            h.y - ny * hw,
          ]).fill({ color: 0xf43f5e, alpha: 0.14 + prog * 0.12 });
          hg.moveTo(h.x + nx * hw, h.y + ny * hw)
            .lineTo(h.x2 + nx * hw, h.y2 + ny * hw)
            .stroke({ width: 2, color: 0xfda4af, alpha: 0.8 });
          hg.moveTo(h.x - nx * hw, h.y - ny * hw)
            .lineTo(h.x2 - nx * hw, h.y2 - ny * hw)
            .stroke({ width: 2, color: 0xfda4af, alpha: 0.8 });
        } else {
          const hw = h.r;
          const coreW = hw * 0.45;
          hg.poly([
            h.x + nx * hw,
            h.y + ny * hw,
            h.x2 + nx * hw,
            h.y2 + ny * hw,
            h.x2 - nx * hw,
            h.y2 - ny * hw,
            h.x - nx * hw,
            h.y - ny * hw,
          ]).fill({ color: 0xf43f5e, alpha: 0.82 });
          hg.poly([
            h.x + nx * coreW,
            h.y + ny * coreW,
            h.x2 + nx * coreW,
            h.y2 + ny * coreW,
            h.x2 - nx * coreW,
            h.y2 - ny * coreW,
            h.x - nx * coreW,
            h.y - ny * coreW,
          ]).fill({ color: 0xfff1f2, alpha: 0.95 });
        }
      }
    }

    for (let i = eddyIdx; i < this.eddyPool.length; i++)
      this.eddyPool[i].visible = false;
    for (let i = mineIdx; i < this.minePool.length; i++)
      this.minePool[i].visible = false;
  }

  private renderPlayer(world: PetalstormWorld): void {
    const show = world.phase !== "title";
    this.shipGlow.visible = show;
    this.shipSprite.visible = show;
    this.lanceSprite.visible = show && world.player.activeLance > 0;
    this.shieldSprite.visible = show && world.player.shieldPetals > 0;

    const sg = this.shipGfx;
    sg.clear();

    if (!show) {
      for (const dr of this.droneSprites) dr.visible = false;
      return;
    }

    const p = world.player;
    const blink =
      p.invincible > 0 ? (Math.sin(this.timeAccum * 26) > 0 ? 0.9 : 0.35) : 1;

    this.shipGlow.position.set(p.x, p.y);
    this.shipGlow.scale.set(p.slowTimeActive ? 0.82 : 0.56);
    this.shipGlow.tint = p.slowTimeActive ? 0xc084fc : 0x67e8f9;
    this.shipGlow.alpha = (p.slowTimeActive ? 0.6 : 0.36) * blink;

    this.shipSprite.position.set(p.x, p.y);
    this.shipSprite.rotation = p.tilt;
    this.shipSprite.scale.set(0.46);
    this.shipSprite.alpha = blink;

    if (this.lanceSprite.visible) {
      this.lanceSprite.position.set(p.x, p.y);
      this.lanceSprite.rotation = p.tilt;
      this.lanceSprite.scale.set(0.48);
      this.lanceSprite.alpha = blink;
    }

    if (this.shieldSprite.visible) {
      this.shieldSprite.position.set(p.x, p.y);
      this.shieldSprite.rotation = this.timeAccum * 1.4;
      this.shieldSprite.scale.set(0.46);
      this.shieldSprite.alpha = 0.55 + p.shieldPetals * 0.14;
    }

    // Orbiting Bloom Drones
    for (let i = 0; i < this.droneSprites.length; i++) {
      const dr = this.droneSprites[i];
      if (p.activeDrones > 0) {
        const a = p.droneAngle + (i * Math.PI * 2) / 3;
        dr.visible = true;
        dr.position.set(p.x + Math.cos(a) * 38, p.y + Math.sin(a) * 38);
        dr.rotation = -this.timeAccum * 3;
        dr.scale.set(0.44);
      } else {
        dr.visible = false;
      }
    }

    // Crystal-clear Pearl Hitbox Core + Graze ring during Slow-Time
    if (p.slowTimeActive) {
      sg.circle(p.x, p.y, p.grazeRadius).stroke({
        width: 1.5,
        color: 0xc4b5fd,
        alpha: 0.45,
      });
    }
    sg.circle(p.x, p.y, p.hitboxRadius + 2).fill({
      color: p.slowTimeActive ? 0xc084fc : 0x38bdf8,
      alpha: 0.85,
    });
    sg.circle(p.x, p.y, p.hitboxRadius).fill(0xffffff);
  }

  private renderEnemiesAndGuardian(world: PetalstormWorld): void {
    let eIdx = 0;
    const accent = GARDENS[world.gardenId].accentColor;
    for (const e of world.enemies) {
      let sp = this.enemyPool[eIdx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.petalWing, anchor: 0.5 });
        this.entityLayer.addChild(sp);
        this.enemyPool.push(sp);
      }
      eIdx++;
      sp.visible = true;
      sp.texture =
        e.kind === "censer" || e.kind === "choir"
          ? this.textures.guardianBody
          : this.textures.petalWing;
      sp.position.set(e.x, e.y);
      sp.rotation =
        e.kind === "censer" || e.kind === "choir"
          ? e.spinAngle * 0.5
          : Math.PI + Math.sin(e.phaseTimer * 3) * 0.2;
      sp.scale.set(e.kind === "censer" || e.kind === "choir" ? 0.28 : 0.2);
      sp.tint = e.hitFlash > 0 ? 0xffffff : accent;
    }
    for (let i = eIdx; i < this.enemyPool.length; i++)
      this.enemyPool[i].visible = false;

    const g = world.guardian;
    if (g) {
      const gDef = GARDENS[g.gardenId];
      this.guardianGlow.visible = true;
      this.guardianGlow.position.set(g.x, g.y);
      this.guardianGlow.scale.set(1.8 + Math.sin(g.wingPulse) * 0.12);
      this.guardianGlow.tint = gDef.wingColorA;
      this.guardianGlow.alpha = 0.4;

      // Render Petal-Shaped Wings radiating symmetrically from the Guardian!
      const half = g.wingCount / 2;
      let wIdx = 0;
      for (const side of [-1, 1]) {
        for (let k = 0; k < half; k++) {
          let wsp = this.guardianWingPool[wIdx];
          if (!wsp) {
            wsp = new Sprite({
              texture: this.textures.petalWing,
              anchor: { x: 0.5, y: 0.9 },
            });
            this.entityLayer.addChildAt(wsp, 1);
            this.guardianWingPool.push(wsp);
          }
          wIdx++;
          wsp.visible = true;
          wsp.position.set(g.x + side * 18, g.y + 4);
          const baseFan = (0.55 + k * 0.42) * g.wingSpread;
          const flap = Math.sin(g.wingPulse + k * 0.5) * 0.1;
          wsp.rotation = side * (baseFan + flap);
          wsp.scale.set(0.55 - k * 0.06, 0.72 - k * 0.05);
          wsp.tint = k % 2 === 0 ? gDef.wingColorA : gDef.wingColorB;
          wsp.alpha = g.hitFlash > 0 ? 1 : 0.88;
        }
      }
      for (let i = wIdx; i < this.guardianWingPool.length; i++) {
        this.guardianWingPool[i].visible = false;
      }

      this.guardianCore.visible = true;
      this.guardianCore.position.set(g.x, g.y);
      this.guardianCore.scale.set(0.52);
      this.guardianCore.tint = g.hitFlash > 0 ? 0xfef08a : gDef.wingColorA;

      // Weak Point Gems
      for (let i = 0; i < g.weakPoints.length; i++) {
        const wp = g.weakPoints[i];
        let wpSp = this.weakPointPool[i];
        if (!wpSp) {
          wpSp = new Sprite({
            texture: this.textures.weakPointGem,
            anchor: 0.5,
          });
          this.entityLayer.addChild(wpSp);
          this.weakPointPool.push(wpSp);
        }
        if (!wp.broken) {
          wpSp.visible = true;
          wpSp.position.set(g.x + wp.offsetX, g.y + wp.offsetY);
          const pulse = 1 + Math.sin(this.timeAccum * 8 + i) * 0.14;
          wpSp.scale.set(0.75 * pulse);
          wpSp.tint = wp.hitFlash > 0 ? 0xffffff : 0xfde047;
        } else {
          wpSp.visible = false;
        }
      }
    } else {
      this.guardianGlow.visible = false;
      this.guardianCore.visible = false;
      for (const w of this.guardianWingPool) w.visible = false;
      for (const wp of this.weakPointPool) wp.visible = false;
    }
  }

  private renderPearlsAndPickups(world: PetalstormWorld): void {
    let prIdx = 0;
    for (const pr of world.pearls) {
      let sp = this.pearlPool[prIdx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.pearlGem,
          anchor: 0.5,
          blendMode: "add",
        });
        this.entityLayer.addChild(sp);
        this.pearlPool.push(sp);
      }
      prIdx++;
      sp.visible = true;
      sp.position.set(pr.x, pr.y);
      sp.scale.set(pr.isLarge ? 0.52 : 0.34);
      sp.alpha = pr.life < 1.5 ? Math.max(0.25, pr.life / 1.5) : 0.95;
    }
    for (let i = prIdx; i < this.pearlPool.length; i++)
      this.pearlPool[i].visible = false;

    let pkIdx = 0;
    for (const pk of world.pickups) {
      let sp = this.pickupPool[pkIdx];
      if (!sp) {
        sp = new Sprite({
          texture: this.textures.pickupOrb,
          anchor: 0.5,
          blendMode: "add",
        });
        this.entityLayer.addChild(sp);
        this.pickupPool.push(sp);
      }
      let lbl = this.pickupLabelPool[pkIdx];
      if (!lbl) {
        lbl = new BitmapText({
          text: "",
          style: { fontFamily: "PetalstormHud", fontSize: 22 },
        });
        lbl.anchor.set(0.5);
        this.textLayer.addChild(lbl);
        this.pickupLabelPool.push(lbl);
      }
      pkIdx++;
      const info = POWERUP_INFO[pk.kind];
      const pulse = 1 + Math.sin(pk.pulse) * 0.1;

      sp.visible = true;
      sp.position.set(pk.x, pk.y);
      sp.scale.set(0.68 * pulse);
      sp.tint = info.color;

      lbl.visible = true;
      if (lbl.text !== info.short) lbl.text = info.short;
      lbl.position.set(pk.x, pk.y);
      lbl.scale.set(0.52);
    }
    for (let i = pkIdx; i < this.pickupPool.length; i++) {
      this.pickupPool[i].visible = false;
      this.pickupLabelPool[i].visible = false;
    }
  }

  private renderBullets(world: PetalstormWorld, settings: PetalSettings): void {
    let idx = 0;
    const hc = settings.highContrastBullets;

    for (const b of world.bullets) {
      let sp = this.bulletPool[idx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.bulletOrb, anchor: 0.5 });
        this.bulletLayer.addChild(sp);
        this.bulletPool.push(sp);
      }
      idx++;
      sp.visible = true;
      sp.position.set(b.x, b.y);
      sp.rotation = b.rot;

      if (!b.fromEnemy) {
        sp.texture =
          b.shape === "lance"
            ? this.textures.bulletLance
            : this.textures.bulletPlayer;
        sp.scale.set(b.shape === "lance" ? 0.56 : 0.45);
        sp.tint = b.color;
        sp.blendMode = "add";
        sp.alpha = 0.92;
      } else {
        sp.texture =
          b.shape === "petal"
            ? this.textures.bulletPetal
            : b.shape === "diamond"
              ? this.textures.bulletDiamond
              : this.textures.bulletOrb;
        const sizeScale = (b.r * (hc ? 3.5 : 2.9)) / 48;
        sp.scale.set(sizeScale);
        sp.tint = hc ? 0xfef08a : b.color;
        sp.blendMode = "normal";
        sp.alpha = 0.98;
      }
    }
    for (let i = idx; i < this.bulletPool.length; i++)
      this.bulletPool[i].visible = false;
  }

  private renderFx(world: PetalstormWorld): void {
    let pIdx = 0;
    for (const pt of world.particles) {
      let sp = this.particlePool[pIdx];
      if (!sp) {
        sp = new Sprite({ texture: this.textures.starDot, anchor: 0.5 });
        this.fxLayer.addChild(sp);
        this.particlePool.push(sp);
      }
      pIdx++;
      sp.visible = true;
      sp.texture = pt.isPetal
        ? this.textures.floatingPetal
        : this.textures.starDot;
      sp.position.set(pt.x, pt.y);
      sp.rotation = pt.rot;
      const lifeRatio =
        pt.maxLife > 100 ? 1 : Math.max(0, 1 - pt.life / pt.maxLife);
      sp.scale.set((pt.size * 1.4) / 32);
      sp.tint = pt.color;
      sp.alpha = pt.alpha * lifeRatio;
      sp.blendMode = pt.isPetal ? "normal" : "add";
    }
    for (let i = pIdx; i < this.particlePool.length; i++)
      this.particlePool[i].visible = false;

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

    let cIdx = 0;
    for (const c of world.callouts) {
      let lbl = this.calloutPool[cIdx];
      if (!lbl) {
        lbl = new BitmapText({
          text: "",
          style: { fontFamily: "PetalstormHud", fontSize: 22 },
        });
        lbl.anchor.set(0.5);
        this.textLayer.addChild(lbl);
        this.calloutPool.push(lbl);
      }
      cIdx++;
      lbl.visible = true;
      if (lbl.text !== c.text) lbl.text = c.text;
      const t = c.life / c.maxLife;
      lbl.position.set(c.x, c.y);
      lbl.tint = c.color;
      lbl.alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
      lbl.scale.set(0.68 * c.scale);
    }
    for (let i = cIdx; i < this.calloutPool.length; i++)
      this.calloutPool[i].visible = false;
  }

  private renderOverlay(world: PetalstormWorld, sw: number, sh: number): void {
    const og = this.overlayGfx;
    og.clear();
    if (world.phase === "playing" && world.player.slowTimeActive) {
      og.rect(0, 0, sw, sh).stroke({
        width: 14,
        color: 0xa855f7,
        alpha: 0.42 + Math.sin(this.timeAccum * 6) * 0.12,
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
