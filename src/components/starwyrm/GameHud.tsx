"use client";

import { Crown, Pause, Shield, Volume2, VolumeX, Zap } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatKeyLabel } from "@/lib/starwyrm/constants";
import type { GameSettings, HudSnapshot } from "@/types/starwyrm";

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  isTouchDevice: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onTouchStick: (active: boolean, angle: number) => void;
  onTouchBoost: (active: boolean) => void;
}

export function GameHud({
  hud,
  settings,
  isTouchDevice,
  onPause,
  onToggleMute,
  onTouchStick,
  onTouchBoost,
}: GameHudProps) {
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const boostPointerIdRef = useRef<number | null>(null);

  const showTouch =
    settings.showTouchControls === "always" ||
    (settings.showTouchControls === "auto" && isTouchDevice);

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas || !settings.showMinimap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const c = size * 0.5;
    const r = c - 8;

    ctx.clearRect(0, 0, size, size);

    // Radar backdrop
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(6, 10, 28, 0.78)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hud.boundaryWarning
      ? "#f43f5e"
      : "rgba(56, 189, 248, 0.45)";
    ctx.stroke();

    // Inner crosshairs
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c, c, r * 0.5, 0, Math.PI * 2);
    ctx.moveTo(c - r, c);
    ctx.lineTo(c + r, c);
    ctx.moveTo(c, c - r);
    ctx.lineTo(c, c + r);
    ctx.stroke();

    const scale = r / hud.arenaRadius;

    for (const blip of hud.minimapBlips) {
      const bx = c + blip.x * scale;
      const by = c + blip.y * scale;
      if (blip.kind === "eddy") {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(168, 85, 247, 0.7)";
        ctx.fill();
      } else if (blip.kind === "flare") {
        ctx.beginPath();
        ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(251, 191, 36, 0.75)";
        ctx.fill();
      } else if (blip.kind === "moon") {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#fde68a";
        ctx.fill();
      } else if (blip.kind === "rivalSmall") {
        ctx.beginPath();
        ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = "#34d399";
        ctx.fill();
      } else if (blip.kind === "rivalLarge") {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#fb7185";
        ctx.fill();
      } else if (blip.kind === "crown") {
        ctx.beginPath();
        ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = "#facc15";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      } else if (blip.kind === "player") {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(hud.playerAngle);
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [
    hud.minimapBlips,
    hud.playerAngle,
    hud.arenaRadius,
    hud.boundaryWarning,
    settings.showMinimap,
  ]);

  const updateStickFromPointer = (clientX: number, clientY: number) => {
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
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    knob.style.transform = `translate(${kx}px, ${ky}px)`;
    if (dist > 6) {
      onTouchStick(true, ang);
    }
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = "translate(0px, 0px)";
    }
    onTouchStick(false, 0);
  };

  const boostPct = Math.round(
    (hud.boostEnergy / Math.max(1, hud.maxBoost)) * 100,
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Score & Stats */}
        <div className="flex flex-col gap-1.5">
          <div className="rounded-2xl border border-cyan-400/25 bg-slate-950/70 px-3.5 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.12)]">
            <div className="flex items-center gap-2.5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300/75">
                  Score
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-black leading-none text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              {hud.hasCrown && (
                <div className="flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.4)]">
                  <Crown className="h-3.5 w-3.5 text-amber-300" />
                  2× CROWN
                </div>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-300 tabular-nums">
              <span>
                LEN <strong className="text-cyan-300">{hud.length}</strong>
              </span>
              <span>
                BEST{" "}
                <strong className="text-amber-300">{hud.bestLength}</strong>
              </span>
              <span>
                MASS <strong className="text-emerald-300">{hud.mass}</strong>
              </span>
              <span>
                BITES{" "}
                <strong className="text-rose-300">{hud.bountyCaptures}</strong>
              </span>
            </div>
          </div>

          {hud.spawnShield > 0 && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-300/40 bg-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-200 backdrop-blur-sm">
              <Shield className="h-3.5 w-3.5" />
              Spawn Shield {hud.spawnShield.toFixed(1)}s
            </div>
          )}
        </div>

        {/* Top-Center Intensity & Event Callouts */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <div className="flex items-center gap-2 rounded-full border border-indigo-400/30 bg-slate-950/70 px-3.5 py-1 text-[11px] font-bold tracking-wider text-indigo-200 backdrop-blur-md">
            <span className="text-fuchsia-300">INTENSITY {hud.intensity}</span>
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
              <span
                className="block h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-200"
                style={{ width: `${Math.round(hud.intensityProgress * 100)}%` }}
              />
            </span>
            {hud.crownEventActive && (
              <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] text-amber-200">
                CROWN SURGE {Math.ceil(hud.crownEventTimer)}s
              </span>
            )}
          </div>

          {hud.boundaryWarning && (
            <div className="animate-pulse rounded-full border border-rose-400/70 bg-rose-600/30 px-3.5 py-1 text-xs font-extrabold tracking-wider text-rose-100 backdrop-blur-sm">
              ⚠ PLASMA BOUNDARY — STEER INWARD
            </div>
          )}

          {hud.activeBanner && (
            <div
              className={`mt-1 rounded-2xl border px-4 py-2 backdrop-blur-md shadow-lg transition-all ${
                hud.activeBanner.tone === "gold"
                  ? "border-amber-300/60 bg-amber-950/75 text-amber-100 shadow-amber-500/20"
                  : hud.activeBanner.tone === "rose"
                    ? "border-rose-400/60 bg-rose-950/75 text-rose-100 shadow-rose-500/20"
                    : "border-cyan-300/50 bg-slate-950/80 text-cyan-100 shadow-cyan-500/20"
              }`}
            >
              <div className="text-sm sm:text-base font-black tracking-wide uppercase">
                {hud.activeBanner.title}
              </div>
              <div className="text-[11px] sm:text-xs font-medium opacity-90">
                {hud.activeBanner.subtitle}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Leaderboard & Controls */}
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
              title={`Pause (${formatKeyLabel(settings.keyBindings.pause)})`}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3 text-xs font-bold text-slate-100 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PAUSE</span>
            </button>
          </div>

          <div className="hidden md:block w-52 rounded-2xl border border-white/12 bg-slate-950/68 px-3 py-2 backdrop-blur-md [@media(max-height:480px)]:hidden">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              <span>Arena Leaders</span>
              <span className="text-cyan-300">
                #{hud.playerRank}/{hud.totalContenders}
              </span>
            </div>
            <div className="space-y-1">
              {hud.leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-lg px-1.5 py-0.5 text-[11px] ${
                    entry.isPlayer
                      ? "bg-cyan-500/20 font-bold text-cyan-200"
                      : "text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-3 text-[10px] text-slate-500">
                      {idx + 1}
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="truncate">{entry.name}</span>
                    {entry.hasCrown && (
                      <Crown className="h-3 w-3 shrink-0 text-amber-300" />
                    )}
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-200">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="relative flex items-end justify-between gap-4">
        {/* Touch Virtual Stick (bottom-left on touch/landscape mobile) */}
        <div className="pointer-events-auto">
          {showTouch && (
            <div
              ref={stickBaseRef}
              onPointerDown={(e) => {
                e.preventDefault();
                stickPointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateStickFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerIdRef.current === e.pointerId) {
                  updateStickFromPointer(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (stickPointerIdRef.current === e.pointerId) {
                  resetStick();
                }
              }}
              onPointerCancel={resetStick}
              className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-cyan-400/40 bg-slate-950/55 backdrop-blur-md"
            >
              <div className="h-16 w-16 rounded-full border border-white/10" />
              <div
                ref={stickKnobRef}
                className="pointer-events-none absolute h-11 w-11 rounded-full border border-cyan-200/80 bg-gradient-to-br from-cyan-300/80 to-blue-500/80 shadow-[0_0_16px_rgba(34,211,238,0.6)]"
              />
            </div>
          )}
        </div>

        {/* Bottom-Center Boost Meter */}
        <div className="mx-auto flex w-56 sm:w-72 flex-col items-center gap-1 rounded-2xl border border-white/15 bg-slate-950/70 px-3.5 py-2 backdrop-blur-md">
          <div className="flex w-full items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em]">
            <span className="flex items-center gap-1 text-cyan-200">
              <Zap className="h-3 w-3 text-amber-300" />
              {hud.boosting ? "BOOSTING" : "BOOST ENERGY"}
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              {boostPct}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                hud.boosting
                  ? "bg-gradient-to-r from-amber-300 via-yellow-300 to-cyan-300 shadow-[0_0_12px_rgba(253,224,71,0.8)]"
                  : boostPct < 15
                    ? "bg-rose-500"
                    : "bg-gradient-to-r from-cyan-400 to-sky-300"
              }`}
              style={{ width: `${boostPct}%` }}
            />
          </div>
        </div>

        {/* Bottom-Right Minimap & Touch Boost */}
        <div className="flex items-end gap-3">
          {showTouch && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                boostPointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchBoost(true);
              }}
              onPointerUp={(e) => {
                if (boostPointerIdRef.current === e.pointerId) {
                  boostPointerIdRef.current = null;
                  onTouchBoost(false);
                }
              }}
              onPointerCancel={() => {
                boostPointerIdRef.current = null;
                onTouchBoost(false);
              }}
              className={`pointer-events-auto flex h-24 w-24 touch-none flex-col items-center justify-center rounded-full border-2 font-black tracking-wider transition ${
                hud.boosting
                  ? "scale-95 border-amber-200 bg-amber-400/45 text-white shadow-[0_0_24px_rgba(251,191,36,0.75)]"
                  : "border-cyan-300/55 bg-cyan-500/25 text-cyan-100 backdrop-blur-md"
              }`}
            >
              <Zap className="h-7 w-7" />
              <span className="text-[11px]">BOOST</span>
            </button>
          )}

          {settings.showMinimap && (
            <div className="hidden sm:flex flex-col items-center rounded-full bg-slate-950/45 p-1 backdrop-blur-sm">
              <canvas
                ref={minimapRef}
                width={118}
                height={118}
                className="block h-[84px] w-[84px] md:h-[118px] md:w-[118px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
