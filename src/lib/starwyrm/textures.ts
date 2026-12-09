import { CanvasSource, Texture } from "pixi.js";

export interface StarwyrmTextures {
  segmentOrb: Texture;
  glowSoft: Texture;
  starDot: Texture;
  nebulaCloud: Texture;
  moteOrb: Texture;
  hyperStar: Texture;
  cometCore: Texture;
  asteroidSmall: Texture;
  asteroidLarge: Texture;
  moonOrb: Texture;
  bountyPearl: Texture;
  mineBody: Texture;
  eddyVortex: Texture;
  crownIcon: Texture;
  destroy: () => void;
}

function makeCanvasTexture(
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

export function createStarwyrmTextures(): StarwyrmTextures {
  // Glossy tintable sphere for worm segments
  const segmentOrb = makeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    const r = s * 0.44;

    // Outer rim + base sphere gradient
    const grad = ctx.createRadialGradient(
      c - r * 0.24,
      c - r * 0.28,
      r * 0.08,
      c,
      c,
      r,
    );
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(235,245,255,0.96)");
    grad.addColorStop(0.78, "rgba(185,205,235,0.92)");
    grad.addColorStop(1, "rgba(95,120,165,0.88)");

    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle crisp inner highlight crescent (glossy arcade shine)
    ctx.beginPath();
    ctx.ellipse(
      c - r * 0.24,
      c - r * 0.3,
      r * 0.36,
      r * 0.18,
      -0.55,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.fill();

    // Rim highlight
    ctx.beginPath();
    ctx.arc(c, c, r - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2.2;
    ctx.stroke();
  });

  // Soft additive radial bloom
  const glowSoft = makeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.3, "rgba(255,255,255,0.42)");
    grad.addColorStop(0.68, "rgba(255,255,255,0.1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  });

  // Crisp background star
  const starDot = makeCanvasTexture(32, (ctx, s) => {
    const c = s / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.32, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  });

  // Translucent multi-lobe nebula cloud
  const nebulaCloud = makeCanvasTexture(256, (ctx, s) => {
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
    void s;
  });

  // Mote orb
  const moteOrb = makeCanvasTexture(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 4, c - 4, 2, c, c, 24);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(235,248,255,0.92)");
    g.addColorStop(0.75, "rgba(180,220,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 24, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hyper-mote 4-point star gem
  const hyperStar = makeCanvasTexture(96, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, 40);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(255,244,180,0.85)");
    g.addColorStop(1, "rgba(255,220,90,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 28 : 10;
      const x = c + Math.cos(a) * r;
      const y = c + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  });

  // Comet teardrop core
  const cometCore = makeCanvasTexture(96, (ctx, s) => {
    const c = s / 2;
    // Tail flare extending left
    const tail = ctx.createLinearGradient(6, c, c + 14, c);
    tail.addColorStop(0, "rgba(103,232,249,0)");
    tail.addColorStop(0.6, "rgba(103,232,249,0.55)");
    tail.addColorStop(1, "rgba(255,255,255,0.95)");
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(6, c);
    ctx.lineTo(c + 10, c - 15);
    ctx.lineTo(c + 10, c + 15);
    ctx.closePath();
    ctx.fill();

    // Bright icy head
    const head = ctx.createRadialGradient(c + 8, c - 3, 2, c + 10, c, 20);
    head.addColorStop(0, "#ffffff");
    head.addColorStop(0.5, "#67e8f9");
    head.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(c + 10, c, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  // Faceted small mineral asteroid
  const asteroidSmall = makeCanvasTexture(96, (ctx, s) => {
    const c = s / 2;
    const pts = [
      [0, -34],
      [25, -22],
      [34, 6],
      [18, 30],
      [-14, 33],
      [-33, 12],
      [-27, -20],
    ];
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    const g = ctx.createLinearGradient(-25, -30, 30, 30);
    g.addColorStop(0, "#cbd5e1");
    g.addColorStop(0.5, "#64748b");
    g.addColorStop(1, "#334155");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#38bdf8";
    ctx.stroke();

    // Glowing mineral crystal vein
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(4, -2);
    ctx.lineTo(14, 14);
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  });

  // Crystal large asteroid
  const asteroidLarge = makeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    const pts = [
      [0, -48],
      [34, -34],
      [48, -2],
      [36, 36],
      [2, 48],
      [-34, 38],
      [-48, 4],
      [-32, -34],
    ];
    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    const g = ctx.createLinearGradient(-40, -40, 42, 42);
    g.addColorStop(0, "#c7d2fe");
    g.addColorStop(0.55, "#4f46e5");
    g.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#e879f9";
    ctx.stroke();

    // Inner crystal shards
    ctx.fillStyle = "rgba(240,171,252,0.55)";
    ctx.beginPath();
    ctx.moveTo(-8, -24);
    ctx.lineTo(16, -6);
    ctx.lineTo(4, 22);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Luminous cratered Moon
  const moonOrb = makeCanvasTexture(160, (ctx, s) => {
    const c = s / 2;
    const r = 56;

    // Halo
    const halo = ctx.createRadialGradient(c, c, r * 0.65, c, c, 78);
    halo.addColorStop(0, "rgba(253,230,138,0.45)");
    halo.addColorStop(1, "rgba(253,230,138,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(c, c, 78, 0, Math.PI * 2);
    ctx.fill();

    // Moon sphere
    const body = ctx.createRadialGradient(c - 18, c - 18, 6, c, c, r);
    body.addColorStop(0, "#fffbeb");
    body.addColorStop(0.5, "#fde68a");
    body.addColorStop(0.88, "#d97706");
    body.addColorStop(1, "#92400e");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();

    // Craters
    const craters = [
      { x: -16, y: -12, r: 12 },
      { x: 18, y: 8, r: 15 },
      { x: -12, y: 22, r: 8 },
      { x: 12, y: -22, r: 7 },
    ];
    for (const cr of craters) {
      ctx.beginPath();
      ctx.arc(c + cr.x, c + cr.y, cr.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(146,64,14,0.28)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,251,235,0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Specular edge
    ctx.beginPath();
    ctx.arc(c, c, r - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,251,235,0.75)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  // Bounty pearl
  const bountyPearl = makeCanvasTexture(64, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 4, c - 4, 2, c, c, 22);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, "#fde047");
    g.addColorStop(0.75, "#fb7185");
    g.addColorStop(1, "rgba(251,113,133,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  // Spiked Void Mine
  const mineBody = makeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    // 8 sharp spikes
    ctx.fillStyle = "#ff4d6d";
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(-7, -28);
      ctx.lineTo(0, -48);
      ctx.lineTo(7, -28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Core shell
    const shell = ctx.createRadialGradient(-8, -8, 4, 0, 0, 32);
    shell.addColorStop(0, "#4c1d3d");
    shell.addColorStop(0.7, "#1e0918");
    shell.addColorStop(1, "#090208");
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fb7185";
    ctx.stroke();

    // Glowing warning core
    const eye = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
    eye.addColorStop(0, "#fff1f2");
    eye.addColorStop(0.45, "#ff2a55");
    eye.addColorStop(1, "rgba(255,42,85,0)");
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  // Black hole accretion spiral
  const eddyVortex = makeCanvasTexture(256, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c);

    const outer = ctx.createRadialGradient(0, 0, 24, 0, 0, 122);
    outer.addColorStop(0, "rgba(10,4,24,0.95)");
    outer.addColorStop(0.32, "rgba(139,92,246,0.55)");
    outer.addColorStop(0.62, "rgba(56,189,248,0.22)");
    outer.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(0, 0, 122, 0, Math.PI * 2);
    ctx.fill();

    // Spiral arms
    for (let arm = 0; arm < 4; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 2);
      ctx.beginPath();
      for (let t = 0; t < 36; t++) {
        const a = t * 0.14;
        const r = 28 + t * 2.4;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        arm % 2 === 0 ? "rgba(196,181,253,0.45)" : "rgba(103,232,249,0.35)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // Event horizon black core + photon ring
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fillStyle = "#03010a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#c084fc";
    ctx.stroke();

    ctx.restore();
  });

  // Cosmic Crown sprite
  const crownIcon = makeCanvasTexture(96, (ctx, s) => {
    const c = s / 2;
    ctx.save();
    ctx.translate(c, c + 6);

    const glow = ctx.createRadialGradient(0, -8, 4, 0, -8, 42);
    glow.addColorStop(0, "rgba(253,224,71,0.75)");
    glow.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -8, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-26, 12);
    ctx.lineTo(-30, -14);
    ctx.lineTo(-12, -2);
    ctx.lineTo(0, -24);
    ctx.lineTo(12, -2);
    ctx.lineTo(30, -14);
    ctx.lineTo(26, 12);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -24, 0, 14);
    grad.addColorStop(0, "#fffbeb");
    grad.addColorStop(0.45, "#fde047");
    grad.addColorStop(1, "#f59e0b");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Gems
    const gems = [
      { x: 0, y: -4, c: "#fb7185" },
      { x: -16, y: 2, c: "#38bdf8" },
      { x: 16, y: 2, c: "#38bdf8" },
    ];
    for (const gm of gems) {
      ctx.beginPath();
      ctx.arc(gm.x, gm.y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = gm.c;
      ctx.fill();
    }

    ctx.restore();
  });

  return {
    segmentOrb,
    glowSoft,
    starDot,
    nebulaCloud,
    moteOrb,
    hyperStar,
    cometCore,
    asteroidSmall,
    asteroidLarge,
    moonOrb,
    bountyPearl,
    mineBody,
    eddyVortex,
    crownIcon,
    destroy: () => {
      segmentOrb.destroy(true);
      glowSoft.destroy(true);
      starDot.destroy(true);
      nebulaCloud.destroy(true);
      moteOrb.destroy(true);
      hyperStar.destroy(true);
      cometCore.destroy(true);
      asteroidSmall.destroy(true);
      asteroidLarge.destroy(true);
      moonOrb.destroy(true);
      bountyPearl.destroy(true);
      mineBody.destroy(true);
      eddyVortex.destroy(true);
      crownIcon.destroy(true);
    },
  };
}
