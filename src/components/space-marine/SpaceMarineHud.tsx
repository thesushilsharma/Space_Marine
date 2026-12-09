"use client";

import {
  Bomb,
  Crosshair,
  Heart,
  Pause,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { PU_TYPES } from "@/lib/game-constants";
import { formatSmKey, SM_H, SM_W } from "@/lib/space-marine/constants";
import type {
  SpaceMarineHudSnapshot,
  SpaceMarineSettings,
} from "@/types/space-marine";

interface SpaceMarineHudProps {
  hud: SpaceMarineHudSnapshot;
  settings: SpaceMarineSettings;
  isTouchDevice: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onTouchStick: (active: boolean, vx: number, vy: number) => void;
  onTouchFire: (active: boolean) => void;
  onTouchBoost: (active: boolean) => void;
  onTouchBomb: () => void;
}

export function SpaceMarineHud({
  hud,
  settings,
  isTouchDevice,
  onPause,
  onToggleMute,
  onTouchStick,
  onTouchFire,
  onTouchBoost,
  onTouchBomb,
}: SpaceMarineHudProps) {
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const stickPointerIdRef = useRef<number | null>(null);

  const showTouch =
    settings.showTouchControls === "always" ||
    (settings.showTouchControls === "auto" && isTouchDevice);

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas || !settings.showMinimap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(4, 8, 24, 0.8)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    const sx = w / SM_W;
    const sy = h / SM_H;

    ctx.fillStyle = "#94a3b8";
    for (const a of hud.minimapEntities.asteroids) {
      ctx.fillRect(a.x * sx - 1.5, a.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = "#fb7185";
    for (const e of hud.minimapEntities.enemies) {
      ctx.fillRect(e.x * sx - 2, e.y * sy - 2, 4, 4);
    }
    if (hud.minimapEntities.boss) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(
        hud.minimapEntities.boss.x * sx,
        hud.minimapEntities.boss.y * sy,
        4.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    for (const pu of hud.minimapEntities.powerups) {
      ctx.fillStyle = pu.color;
      ctx.beginPath();
      ctx.arc(pu.x * sx, pu.y * sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const pl = hud.minimapEntities.player;
    ctx.save();
    ctx.translate(pl.x * sx, pl.y * sy);
    ctx.rotate(pl.rot);
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3.5, 4);
    ctx.lineTo(-3.5, 4);
    ctx.closePath();
    ctx.fillStyle = "#22e8ff";
    ctx.fill();
    ctx.restore();
  }, [hud.minimapEntities, settings.showMinimap]);

  const updateStick = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    const knob = stickKnobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxR = rect.width * 0.36;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(ang) * clamped}px, ${Math.sin(ang) * clamped}px)`;
    if (dist > 6) {
      onTouchStick(true, dx / Math.max(1, dist), dy / Math.max(1, dist));
    } else {
      onTouchStick(false, 0, 0);
    }
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = "translate(0px, 0px)";
    }
    onTouchStick(false, 0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Score, Wave, Lives */}
        <div className="rounded-2xl border border-cyan-400/25 bg-slate-950/72 px-3.5 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.12)]">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300/75">
                Score
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black leading-none text-white tabular-nums">
                {hud.score.toLocaleString()}
              </div>
            </div>
            {hud.multiplier > 1 && (
              <div className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-xs font-black text-amber-200">
                ×{hud.multiplier}
              </div>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-300 tabular-nums">
            <span>
              WAVE{" "}
              <strong className="text-cyan-300">
                {hud.wave}/{hud.maxWaves}
              </strong>
            </span>
            <span className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].slice(0, Math.max(0, hud.lives)).map((slot) => (
                <Heart
                  key={`life-${slot}`}
                  className="h-3.5 w-3.5 fill-rose-500 text-rose-400"
                />
              ))}
            </span>
            <span>
              BEST{" "}
              <strong className="text-amber-300">
                {hud.bestScore.toLocaleString()}
              </strong>
            </span>
          </div>
        </div>

        {/* Top-Center Boss Bar & Wave Banner */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          {hud.combo > 3 && (
            <div className="rounded-full border border-amber-300/40 bg-amber-500/15 px-3 py-0.5 text-xs font-black tracking-wider text-amber-200 backdrop-blur-sm">
              COMBO {hud.combo}
            </div>
          )}

          {hud.showBoss && (
            <div className="w-48 sm:w-64 rounded-2xl border border-rose-400/50 bg-slate-950/80 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center justify-between text-[10px] font-black tracking-[0.18em] text-rose-300">
                <span>DREADNOUGHT</span>
                <span className="font-mono">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-rose-950">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.announceOpacity > 0 && (
            <div
              className="mt-2 rounded-2xl border border-cyan-300/50 bg-slate-950/85 px-5 py-2 text-base sm:text-xl font-black tracking-[0.18em] text-cyan-200 backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.28)]"
              style={{ opacity: hud.announceOpacity }}
            >
              {hud.announceText}
            </div>
          )}
        </div>

        {/* Top-Right Controls & Active Powerups */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              title={settings.muted ? "Unmute Audio" : "Mute Audio"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/75 text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300"
            >
              {settings.muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onPause}
              title={`Pause (${formatSmKey(settings.keyBindings.pause)})`}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3 text-xs font-bold text-slate-100 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PAUSE</span>
            </button>
          </div>

          <div className="flex flex-col items-end gap-1">
            {Object.entries(hud.activePU).map(([k, v]) => {
              if (v <= 0) return null;
              const info = PU_TYPES.find((p) => p.id === k);
              if (!info) return null;
              const pct = Math.min(100, Math.round((v / 360) * 100));
              const hex = `#${info.color.toString(16).padStart(6, "0")}`;
              return (
                <div
                  key={k}
                  className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm"
                  style={{
                    color: hex,
                    borderColor: `${hex}66`,
                    backgroundColor: "rgba(5, 8, 22, 0.78)",
                  }}
                >
                  {info.label} {pct}%
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Touch Stick + PWR & Bomb Status */}
        <div className="flex items-end gap-3">
          {showTouch && (
            <div
              ref={stickBaseRef}
              onPointerDown={(e) => {
                e.preventDefault();
                stickPointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerIdRef.current === e.pointerId) {
                  updateStick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (stickPointerIdRef.current === e.pointerId) {
                  resetStick();
                }
              }}
              onPointerCancel={resetStick}
              className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-cyan-400/40 bg-slate-950/55 backdrop-blur-md"
            >
              <div className="h-16 w-16 rounded-full border border-white/10" />
              <div
                ref={stickKnobRef}
                className="pointer-events-none absolute h-11 w-11 rounded-full border border-cyan-200/80 bg-gradient-to-br from-cyan-300/80 to-blue-500/80 shadow-[0_0_16px_rgba(34,211,238,0.6)]"
              />
            </div>
          )}

          <div className="rounded-2xl border border-white/15 bg-slate-950/72 px-3 py-2 backdrop-blur-md">
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider">
              <span className="text-amber-300">
                PWR {hud.ammo}/{hud.maxAmmo}
              </span>
              <span className="flex items-center gap-1 text-rose-300">
                <Bomb className="h-3 w-3" />
                {hud.bombs}
              </span>
              <span
                className={
                  hud.boostCooldown === 0 ? "text-cyan-300" : "text-slate-500"
                }
              >
                {hud.boostCooldown === 0 ? "DASH READY" : "CHARGING"}
              </span>
            </div>
            <div className="mt-1.5 flex gap-1">
              {Array.from({ length: hud.maxAmmo }, (_, slot) => slot + 1).map(
                (slot) => (
                  <span
                    key={`ammo-${slot}`}
                    className={`h-2.5 w-2 rounded-sm transition-all ${
                      slot <= hud.ammo
                        ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.75)]"
                        : "bg-slate-800"
                    }`}
                  />
                ),
              )}
            </div>
          </div>
        </div>

        {/* Bottom-Right: Touch Action Buttons & Minimap */}
        <div className="flex items-end gap-2.5">
          {showTouch && (
            <div className="pointer-events-auto flex items-end gap-2">
              <button
                type="button"
                onClick={onTouchBomb}
                disabled={hud.bombs <= 0}
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-rose-400/60 bg-rose-500/25 text-rose-100 backdrop-blur-md disabled:opacity-35"
              >
                <Bomb className="h-5 w-5" />
                <span className="text-[9px] font-black">BOMB</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchBoost(true);
                }}
                onPointerUp={() => onTouchBoost(false)}
                onPointerCancel={() => onTouchBoost(false)}
                className="flex h-16 w-16 touch-none flex-col items-center justify-center rounded-full border-2 border-amber-300/60 bg-amber-500/25 text-amber-100 backdrop-blur-md"
              >
                <Zap className="h-5 w-5" />
                <span className="text-[9px] font-black">DASH</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchFire(true);
                }}
                onPointerUp={() => onTouchFire(false)}
                onPointerCancel={() => onTouchFire(false)}
                className="flex h-20 w-20 touch-none flex-col items-center justify-center rounded-full border-2 border-cyan-300/70 bg-cyan-500/30 text-white backdrop-blur-md shadow-[0_0_18px_rgba(34,211,238,0.4)]"
              >
                <Crosshair className="h-6 w-6" />
                <span className="text-[10px] font-black">FIRE</span>
              </button>
            </div>
          )}

          {settings.showMinimap && (
            <div className="hidden sm:block rounded-xl bg-slate-950/60 p-1 backdrop-blur-sm">
              <canvas
                ref={minimapRef}
                width={126}
                height={76}
                className="block rounded-lg h-[60px] w-[100px] md:h-[76px] md:w-[126px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
