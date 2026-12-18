/**
 * src/lib/physics.ts
 *
 * Pure-TypeScript 2D kinematics and collision helpers for Space Marine.
 */

type Vec2 = { x: number; y: number };
type Circle = Vec2 & { r: number };
type Movable = Vec2 & { vx: number; vy: number; av?: number; rot?: number };

export const Physics = {
  integrate(entities: Movable[], dt: number) {
    for (const e of entities) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.av !== undefined && e.rot !== undefined) {
        e.rot += e.av * dt;
      }
    }
  },

  hit(a: Circle, b: Circle, extra = 0) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const sum = a.r + b.r + extra;
    return dx * dx + dy * dy < sum * sum;
  },

  wrap(e: Circle, w: number, h: number) {
    if (e.x < -e.r) e.x = w + e.r;
    else if (e.x > w + e.r) e.x = -e.r;
    if (e.y < -e.r) e.y = h + e.r;
    else if (e.y > h + e.r) e.y = -e.r;
  },

  thrust(angle: number, force: number) {
    return {
      vx: Math.sin(angle) * force,
      vy: -Math.cos(angle) * force,
    };
  },

  clampSpeed(e: { vx: number; vy: number }, max: number) {
    const s = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
    if (s > max) {
      e.vx = (e.vx / s) * max;
      e.vy = (e.vy / s) * max;
    }
  },

  dist(a: Vec2, b: Vec2) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  },

  angleTo(a: Vec2, b: Vec2) {
    return Math.atan2(b.y - a.y, b.x - a.x);
  },
};
