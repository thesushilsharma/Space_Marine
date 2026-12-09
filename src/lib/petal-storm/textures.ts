import { CanvasSource, Texture } from "pixi.js";

export interface PetalstormTextures {
  pearlShip: Texture;
  lanceProngs: Texture;
  bloomDrone: Texture;
  shieldMandala: Texture;
  guardianBody: Texture;
  petalWing: Texture;
  weakPointGem: Texture;
  bulletPlayer: Texture;
  bulletLance: Texture;
  bulletOrb: Texture;
  bulletPetal: Texture;
  bulletDiamond: Texture;
  pearlGem: Texture;
  pickupOrb: Texture;
  sporeMine: Texture;
  chronoEddy: Texture;
  glowSoft: Texture;
  starDot: Texture;
  nebulaCloud: Texture;
  floatingPetal: Texture;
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

export function createPetalstormTextures(): PetalstormTextures {
  // Pearl-powered Moth/Skiff starship (pointing UP)
  const pearlShip = makeTex(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    // Iridescent petal-shaped twin wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(4, -22);
      ctx.bezierCurveTo(36, -10, 44, 18, 22, 34);
      ctx.quadraticCurveTo(10, 22, 4, 26);
      ctx.closePath();
      const wingGrad = ctx.createLinearGradient(4, -22, 34, 32);
      wingGrad.addColorStop(0, "#ffffff");
      wingGrad.addColorStop(0.45, "#a5f3fc");
      wingGrad.addColorStop(1, "#38bdf8");
      ctx.fillStyle = wingGrad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    }

    // Sleek central spire fuselage
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(11, 8);
    ctx.lineTo(0, 28);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    const hullGrad = ctx.createLinearGradient(0, -44, 0, 28);
    hullGrad.addColorStop(0, "#ffffff");
    hullGrad.addColorStop(0.5, "#e0f2fe");
    hullGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.restore();
  });

  // Pearl Lance prongs attachment (visible upgrade when Pearl Lance is active!)
  const lanceProngs = makeTex(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    for (const ox of [-18, 18]) {
      ctx.beginPath();
      ctx.moveTo(ox, -54);
      ctx.lineTo(ox + 6, -6);
      ctx.lineTo(ox, 10);
      ctx.lineTo(ox - 6, -6);
      ctx.closePath();
      ctx.fillStyle = "#67e8f9";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    }
    ctx.restore();
  });

  // Orbiting Bloom Drone
  const bloomDrone = makeTex(64, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.ellipse(0, -11, 5, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#fde047";
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
  });

  // 6-petal Shield Blossom Mandala
  const shieldMandala = makeTex(160, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.strokeStyle = "rgba(94, 234, 212, 0.85)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, -48, 16, 26, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(94, 234, 212, 0.14)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  // Colossal Guardian Body Core (tintable)
  const guardianBody = makeTex(256, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    // Ornate crown crest
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.lineTo(36, -34);
    ctx.lineTo(54, 18);
    ctx.lineTo(24, 68);
    ctx.lineTo(0, 84);
    ctx.lineTo(-24, 68);
    ctx.lineTo(-54, 18);
    ctx.lineTo(-36, -34);
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, -14, 10, 0, 0, 92);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, "#e2e8f0");
    grad.addColorStop(1, "#475569");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Inner blossom gem socket
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.restore();
  });

  // Dramatic Petal-Shaped Wing (drawn extending UP/OUT from base at bottom-center, tintable!)
  const petalWing = makeTex(256, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, s - 22);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-56, -54, -64, -158, 0, -214);
    ctx.bezierCurveTo(64, -158, 56, -54, 0, 0);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, 0, 0, -214);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.45, "rgba(241,245,249,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0.45)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Luminous vein rib down petal center
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -186);
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  });

  // Guardian Weak Point Gem
  const weakPointGem = makeTex(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, 24);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "#fde047");
    g.addColorStop(0.8, "rgba(251,113,133,0.7)");
    g.addColorStop(1, "rgba(251,113,133,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 12, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  // Player pearl bolt
  const bulletPlayer = makeTex(48, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(103,232,249,0.8)";
    ctx.stroke();
    ctx.restore();
  });

  // Player Pearl Lance spear
  const bulletLance = makeTex(64, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(9, 4);
    ctx.lineTo(0, 26);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#67e8f9";
    ctx.stroke();
    ctx.restore();
  });

  // High-contrast Enemy Orb (white core + vivid halo + dark rim for instant readability!)
  const bulletOrb = makeTex(48, (ctx, s) => {
    const c = s / 2;
    ctx.beginPath();
    ctx.arc(c, c, 18, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c, c, 13, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.stroke();
  });

  // High-contrast Enemy Petal Dart (points UP)
  const bulletPetal = makeTex(48, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.bezierCurveTo(13, -6, 11, 10, 0, 17);
    ctx.bezierCurveTo(-11, 10, -13, -6, 0, -18);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.stroke();
    ctx.restore();
  });

  // High-contrast Enemy Diamond Shard
  const bulletDiamond = makeTex(48, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.stroke();
    ctx.restore();
  });

  // Radiant Pearl collectible
  const pearlGem = makeTex(48, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 4, c - 4, 2, c, c, 18);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#e0f2fe");
    g.addColorStop(0.85, "#fde68a");
    g.addColorStop(1, "rgba(253,230,138,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  const pickupOrb = makeTex(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 5, c - 5, 3, c, c, 26);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "rgba(255,255,255,0.92)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 19, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  const sporeMine = makeTex(96, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, -24, 8, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#5eead4";
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.restore();
  });

  const chronoEddy = makeTex(192, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    for (let arm = 0; arm < 5; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI * 2) / 5);
      ctx.beginPath();
      for (let t = 0; t < 28; t++) {
        const a = t * 0.16;
        const r = 14 + t * 2.4;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(196, 181, 253, 0.5)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  });

  const glowSoft = makeTex(128, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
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
      { x: 110, y: 120, r: 95, a: 0.34 },
      { x: 155, y: 105, r: 78, a: 0.28 },
      { x: 128, y: 155, r: 84, a: 0.24 },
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

  const floatingPetal = makeTex(32, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
  });

  return {
    pearlShip,
    lanceProngs,
    bloomDrone,
    shieldMandala,
    guardianBody,
    petalWing,
    weakPointGem,
    bulletPlayer,
    bulletLance,
    bulletOrb,
    bulletPetal,
    bulletDiamond,
    pearlGem,
    pickupOrb,
    sporeMine,
    chronoEddy,
    glowSoft,
    starDot,
    nebulaCloud,
    floatingPetal,
    destroy: () => {
      pearlShip.destroy(true);
      lanceProngs.destroy(true);
      bloomDrone.destroy(true);
      shieldMandala.destroy(true);
      guardianBody.destroy(true);
      petalWing.destroy(true);
      weakPointGem.destroy(true);
      bulletPlayer.destroy(true);
      bulletLance.destroy(true);
      bulletOrb.destroy(true);
      bulletPetal.destroy(true);
      bulletDiamond.destroy(true);
      pearlGem.destroy(true);
      pickupOrb.destroy(true);
      sporeMine.destroy(true);
      chronoEddy.destroy(true);
      glowSoft.destroy(true);
      starDot.destroy(true);
      nebulaCloud.destroy(true);
      floatingPetal.destroy(true);
    },
  };
}
