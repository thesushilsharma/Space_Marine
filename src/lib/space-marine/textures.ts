import { CanvasSource, Texture } from "pixi.js";

export interface SpaceMarineTextures {
  shipHull: Texture;
  shipTrim: Texture;
  thrusterFlame: Texture;
  asteroidVariants: Texture[];
  enemyScout: Texture;
  enemyGunship: Texture;
  bossDreadnought: Texture;
  boltPlayer: Texture;
  boltEnemy: Texture;
  powerupOrb: Texture;
  glowSoft: Texture;
  starDot: Texture;
  nebulaCloud: Texture;
  debrisShard: Texture;
  destroy: () => void;
}

function makeTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    draw(ctx, size);
  }
  return new Texture({
    source: new CanvasSource({ resource: canvas, transparent: true }),
  });
}

export function createSpaceMarineTextures(): SpaceMarineTextures {
  // Tintable glossy starfighter hull (pointing UP)
  const shipHull = makeTex(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    // Outer wing body
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(14, -12);
    ctx.lineTo(42, 22);
    ctx.lineTo(36, 36);
    ctx.lineTo(14, 24);
    ctx.lineTo(0, 32);
    ctx.lineTo(-14, 24);
    ctx.lineTo(-36, 36);
    ctx.lineTo(-42, 22);
    ctx.lineTo(-14, -12);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -46, 0, 36);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.38, "#cbd5e1");
    grad.addColorStop(1, "#334155");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Glossy cockpit canopy
    const canopy = ctx.createRadialGradient(-3, -14, 2, 0, -10, 14);
    canopy.addColorStop(0, "#ffffff");
    canopy.addColorStop(0.5, "#67e8f9");
    canopy.addColorStop(1, "#0369a1");
    ctx.beginPath();
    ctx.ellipse(0, -10, 7, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = canopy;
    ctx.fill();

    ctx.restore();
  });

  // Wingtip accent trim overlay (tintable)
  const shipTrim = makeTex(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-36, 26);
    ctx.lineTo(-18, -4);
    ctx.moveTo(36, 26);
    ctx.lineTo(18, -4);
    ctx.moveTo(-10, 18);
    ctx.lineTo(0, -26);
    ctx.lineTo(10, 18);
    ctx.stroke();
    ctx.restore();
  });

  const thrusterFlame = makeTex(96, (ctx, s) => {
    const c = s / 2;
    const grad = ctx.createRadialGradient(c, 16, 2, c, 36, 36);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.75, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(c - 15, 10);
    ctx.quadraticCurveTo(c, 88, c + 15, 10);
    ctx.closePath();
    ctx.fill();
  });

  // 3 Asteroid cratered rock variants (tintable)
  const asteroidVariants = [0, 1, 2].map((variant) =>
    makeTex(128, (ctx, s) => {
      const c = s / 2;
      const sides = 8 + variant;
      ctx.save();
      ctx.translate(c, c);
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const wobble = 0.78 + 0.22 * Math.sin(i * 2.7 + variant * 1.9);
        const r = 46 * wobble;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(-14, -16, 4, 0, 0, 50);
      grad.addColorStop(0, "#f1f5f9");
      grad.addColorStop(0.55, "#94a3b8");
      grad.addColorStop(1, "#334155");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#e2e8f0";
      ctx.stroke();

      // Craters
      const craters = [
        { x: -14, y: -10, r: 9 },
        { x: 16, y: 12, r: 11 },
        { x: -6, y: 18, r: 6 },
      ];
      for (const cr of craters) {
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(15,23,42,0.32)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }),
  );

  // Enemy Scout Interceptor (crimson dart pointing UP)
  const enemyScout = makeTex(96, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(28, 24);
    ctx.lineTo(8, 12);
    ctx.lineTo(0, 22);
    ctx.lineTo(-8, 12);
    ctx.lineTo(-28, 24);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -34, 0, 24);
    grad.addColorStop(0, "#fda4af");
    grad.addColorStop(0.5, "#e11d48");
    grad.addColorStop(1, "#4c0519");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fecdd3";
    ctx.stroke();

    // Core eye
    ctx.beginPath();
    ctx.arc(0, -4, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.restore();
  });

  // Enemy Gunship Cruiser
  const enemyGunship = makeTex(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(20, -22);
    ctx.lineTo(44, 16);
    ctx.lineTo(28, 36);
    ctx.lineTo(12, 22);
    ctx.lineTo(-12, 22);
    ctx.lineTo(-28, 36);
    ctx.lineTo(-44, 16);
    ctx.lineTo(-20, -22);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -44, 0, 36);
    grad.addColorStop(0, "#fed7aa");
    grad.addColorStop(0.45, "#ea580c");
    grad.addColorStop(1, "#431407");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fde68a";
    ctx.stroke();

    // Twin cannons + core
    ctx.beginPath();
    ctx.arc(0, -2, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.restore();
  });

  // Dreadnought Boss
  const bossDreadnought = makeTex(256, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    // Outer armored octagon carapace
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(54, -46);
    ctx.lineTo(102, 26);
    ctx.lineTo(62, 92);
    ctx.lineTo(0, 64);
    ctx.lineTo(-62, 92);
    ctx.lineTo(-102, 26);
    ctx.lineTo(-54, -46);
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, -20, 12, 0, 0, 108);
    grad.addColorStop(0, "#fca5a5");
    grad.addColorStop(0.42, "#dc2626");
    grad.addColorStop(0.82, "#7f1d1d");
    grad.addColorStop(1, "#2a060b");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fecaca";
    ctx.stroke();

    // Inner wing ribs
    ctx.beginPath();
    ctx.moveTo(-28, -50);
    ctx.lineTo(-56, -12);
    ctx.lineTo(-42, 42);
    ctx.lineTo(0, 26);
    ctx.lineTo(42, 42);
    ctx.lineTo(56, -12);
    ctx.lineTo(28, -50);
    ctx.closePath();
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Reactor core
    const core = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.45, "#fde047");
    core.addColorStop(0.85, "#ef4444");
    core.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Twin side emitters
    for (const ox of [-44, 44]) {
      ctx.beginPath();
      ctx.arc(ox, -16, 11, 0, Math.PI * 2);
      ctx.fillStyle = "#fdba74";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    }

    ctx.restore();
  });

  // Player plasma bolt
  const boltPlayer = makeTex(48, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, 20);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.42, "rgba(255,255,255,0.92)");
    g.addColorStop(0.75, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  // Enemy high-contrast plasma orb
  const boltEnemy = makeTex(48, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 3, c, c, 20);
    g.addColorStop(0, "#fffbeb");
    g.addColorStop(0.45, "#ff6b6b");
    g.addColorStop(0.78, "rgba(255,51,0,0.45)");
    g.addColorStop(1, "rgba(255,51,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 9, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Glossy power-up orb
  const powerupOrb = makeTex(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 6, c - 6, 3, c, c, 26);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.4, "rgba(255,255,255,0.9)");
    g.addColorStop(0.8, "rgba(255,255,255,0.28)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c, c, 19, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  const glowSoft = makeTex(128, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,0.92)");
    g.addColorStop(0.35, "rgba(255,255,255,0.38)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const starDot = makeTex(32, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const nebulaCloud = makeTex(256, (ctx) => {
    const blobs = [
      { x: 110, y: 120, r: 95, a: 0.32 },
      { x: 155, y: 105, r: 78, a: 0.25 },
      { x: 128, y: 155, r: 84, a: 0.22 },
    ];
    for (const b of blobs) {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(255,255,255,${b.a})`);
      g.addColorStop(0.55, `rgba(255,255,255,${b.a * 0.42})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const debrisShard = makeTex(32, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(c, 4);
    ctx.lineTo(s - 5, s - 6);
    ctx.lineTo(5, s - 8);
    ctx.closePath();
    ctx.fill();
  });

  return {
    shipHull,
    shipTrim,
    thrusterFlame,
    asteroidVariants,
    enemyScout,
    enemyGunship,
    bossDreadnought,
    boltPlayer,
    boltEnemy,
    powerupOrb,
    glowSoft,
    starDot,
    nebulaCloud,
    debrisShard,
    destroy: () => {
      shipHull.destroy(true);
      shipTrim.destroy(true);
      thrusterFlame.destroy(true);
      for (const t of asteroidVariants) t.destroy(true);
      enemyScout.destroy(true);
      enemyGunship.destroy(true);
      bossDreadnought.destroy(true);
      boltPlayer.destroy(true);
      boltEnemy.destroy(true);
      powerupOrb.destroy(true);
      glowSoft.destroy(true);
      starDot.destroy(true);
      nebulaCloud.destroy(true);
      debrisShard.destroy(true);
    },
  };
}
