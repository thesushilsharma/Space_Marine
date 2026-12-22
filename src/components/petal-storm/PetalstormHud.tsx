"use client";

import {
  Clock,
  Crosshair,
  Heart,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatPetalKey } from "@/lib/petal-storm/constants";
import type { PetalHudSnapshot, PetalSettings } from "@/types/petal-storm";

interface PetalstormHudProps {
  hud: PetalHudSnapshot;
  settings: PetalSettings;
  isTouchDevice: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onTouchStick: (active: boolean, mx: number, my: number) => void;
  onTouchSlow: (active: boolean) => void;
  onTouchFire: (active: boolean) => void;
  onTouchPower: () => void;
}

export function PetalstormHud({
  hud,
  settings,
  isTouchDevice,
  onPause,
  onToggleMute,
  onToggleAutoFire,
  onTouchStick,
  onTouchSlow,
  onTouchFire,
  onTouchPower,
}: PetalstormHudProps) {
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const stickPointerIdRef = useRef<number | null>(null);

  const showTouch =
    settings.showTouchControls === "always" ||
    (settings.showTouchControls === "auto" && isTouchDevice);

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
      onTouchStick(
        true,
        (dx / Math.max(1, dist)) * (clamped / maxR),
        (dy / Math.max(1, dist)) * (clamped / maxR),
      );
    } else {
      onTouchStick(false, 0, 0);
    }
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    if (stickKnobRef.current)
      stickKnobRef.current.style.transform = "translate(0px, 0px)";
    onTouchStick(false, 0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Score, Pearls, Lives */}
        <div className="apple-glass-hud rounded-2xl border border-teal-300/25 px-3.5 py-2">
          <div className="flex items-center gap-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-200/75">
                Garden {hud.gardenId} • Score
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black leading-none text-white tabular-nums">
                {hud.score.toLocaleString()}
              </div>
            </div>
            {hud.multiplier > 1 && (
              <div className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 text-xs font-black text-amber-200">
                ×{hud.multiplier}
              </div>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-300 tabular-nums">
            <span className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].slice(0, Math.max(0, hud.lives)).map((slot) => (
                <Heart
                  key={`ps-life-${slot}`}
                  className="h-3.5 w-3.5 fill-rose-400 text-rose-300"
                />
              ))}
            </span>
            <span>
              PEARLS <strong className="text-cyan-200">{hud.pearls}</strong>
            </span>
            <span>
              GRAZE <strong className="text-fuchsia-300">{hud.grazes}</strong>
            </span>
          </div>
        </div>

        {/* Top-Center Guardian / Stage Progress */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          {hud.guardian ? (
            <div className="apple-glass-hud w-52 sm:w-72 rounded-2xl border border-rose-300/50 px-3.5 py-2">
              <div className="flex items-center justify-between text-[10px] font-black tracking-[0.16em] text-rose-200">
                <span>
                  {hud.guardian.name} • PHASE {hud.guardian.phase}/
                  {hud.guardian.maxPhases}
                </span>
                <span className="font-mono tabular-nums">
                  {hud.guardian.hp}/{hud.guardian.maxHp}
                </span>
              </div>
              <Progress
                value={Math.max(
                  0,
                  Math.round(
                    (hud.guardian.hp / Math.max(1, hud.guardian.maxHp)) * 100,
                  ),
                )}
                className="mt-1.5 w-full [&_[data-slot=progress-track]]:h-2.5 [&_[data-slot=progress-track]]:bg-rose-950 [&_[data-slot=progress-indicator]]:bg-gradient-to-r [&_[data-slot=progress-indicator]]:from-rose-400 [&_[data-slot=progress-indicator]]:via-fuchsia-400 [&_[data-slot=progress-indicator]]:to-amber-300"
              />
            </div>
          ) : (
            <div className="apple-glass-hud flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-teal-100">
              <span className="truncate max-w-[140px] sm:max-w-none">
                {hud.gardenName}
              </span>
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-teal-300 to-fuchsia-400 transition-all duration-200"
                  style={{ width: `${Math.round(hud.stageProgress * 100)}%` }}
                />
              </span>
            </div>
          )}

          {hud.banner && (
            <div
              className={`mt-1 rounded-2xl border px-4 py-2 backdrop-blur-md shadow-lg ${
                hud.banner.tone === "rose"
                  ? "border-rose-300/55 bg-rose-950/80 text-rose-100"
                  : hud.banner.tone === "gold"
                    ? "border-amber-300/55 bg-amber-950/80 text-amber-100"
                    : "border-teal-300/50 bg-slate-950/82 text-teal-100"
              }`}
            >
              <div className="text-sm sm:text-base font-black tracking-wide uppercase">
                {hud.banner.title}
              </div>
              <div className="text-[11px] sm:text-xs font-medium opacity-90">
                {hud.banner.subtitle}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Controls & Active Power-Ups */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleAutoFire}
              aria-pressed={settings.autoFire}
              title="Toggle Auto-Fire"
              className={`apple-glass-hud hidden sm:inline-flex h-9 px-2.5 text-[11px] font-bold ${
                settings.autoFire
                  ? "border-teal-300/50 bg-teal-500/20 text-teal-200"
                  : "text-muted-foreground"
              }`}
            >
              AUTO {settings.autoFire ? "ON" : "OFF"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleMute}
              aria-pressed={!settings.muted}
              aria-label={settings.muted ? "Unmute Audio" : "Mute Audio"}
              title={settings.muted ? "Unmute Audio" : "Mute Audio"}
              className="apple-glass-hud hover:border-teal-300/50 hover:text-teal-200"
            >
              {settings.muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPause}
              title={`Pause (${formatPetalKey(settings.keyBindings.pause)})`}
              className="apple-glass-hud h-9 px-3 text-xs font-bold hover:border-teal-300/50 hover:text-teal-200"
            >
              <Pause data-icon="inline-start" />
              <span className="hidden sm:inline">PAUSE</span>
            </Button>
          </div>

          <div className="flex flex-col items-end gap-1">
            {hud.activeLance > 0 && (
              <div className="rounded-full border border-cyan-300/50 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                PEARL LANCE {hud.activeLance.toFixed(1)}s
              </div>
            )}
            {hud.activeDrones > 0 && (
              <div className="rounded-full border border-amber-300/50 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                BLOOM DRONES {hud.activeDrones.toFixed(1)}s
              </div>
            )}
            {hud.shieldPetals > 0 && (
              <div className="flex items-center gap-1 rounded-full border border-teal-300/50 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                <Shield className="h-3 w-3" />
                SHIELD ×{hud.shieldPetals}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Touch Stick */}
        <div className="pointer-events-auto">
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
                if (stickPointerIdRef.current === e.pointerId)
                  updateStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (stickPointerIdRef.current === e.pointerId) resetStick();
              }}
              onPointerCancel={resetStick}
              className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-teal-300/45 bg-slate-950/55 backdrop-blur-md"
            >
              <div className="h-16 w-16 rounded-full border border-white/10" />
              <div
                ref={stickKnobRef}
                className="pointer-events-none absolute h-11 w-11 rounded-full border border-teal-100/80 bg-gradient-to-br from-teal-300/80 to-violet-500/80 shadow-[0_0_16px_rgba(94,234,212,0.55)]"
              />
            </div>
          )}
        </div>

        {/* Center Meters: Slow-Time & Resonance Power */}
        <div className="mx-auto grid w-64 sm:w-96 grid-cols-2 gap-2.5 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-2 backdrop-blur-md">
          <div>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-violet-200">
                <Clock className="h-3 w-3 text-violet-300" />
                {hud.slowTimeActive ? "BENDING TIME" : "SLOW-TIME"}
              </span>
              <span className="font-mono text-slate-300">{hud.slowMeter}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  hud.slowTimeActive
                    ? "bg-gradient-to-r from-violet-400 to-fuchsia-300 shadow-[0_0_10px_rgba(192,132,252,0.85)]"
                    : "bg-gradient-to-r from-indigo-400 to-violet-300"
                }`}
                style={{ width: `${hud.slowMeter}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-pink-200">
                <Sparkles className="h-3 w-3 text-pink-300" />
                {hud.resonance >= 100
                  ? `BURST (${formatPetalKey(settings.keyBindings.powerUp)})`
                  : hud.resonance >= 55
                    ? `BLOOM (${formatPetalKey(settings.keyBindings.powerUp)})`
                    : "RESONANCE"}
              </span>
              <span className="font-mono text-slate-300">{hud.resonance}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  hud.resonance >= 100
                    ? "bg-gradient-to-r from-pink-400 via-amber-300 to-cyan-300 shadow-[0_0_12px_rgba(244,114,182,0.85)]"
                    : hud.resonance >= 55
                      ? "bg-gradient-to-r from-cyan-400 to-pink-400"
                      : "bg-slate-500"
                }`}
                style={{ width: `${hud.resonance}%` }}
              />
            </div>
          </div>
        </div>

        {/* Touch Action Buttons */}
        <div className="pointer-events-auto flex items-end gap-2">
          {showTouch && (
            <>
              <button
                type="button"
                onClick={onTouchPower}
                disabled={hud.resonance < 55}
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-pink-300/65 bg-pink-500/25 text-pink-100 backdrop-blur-md disabled:opacity-35"
              >
                <Zap className="h-5 w-5" />
                <span className="text-[9px] font-black">
                  {hud.resonance >= 100 ? "BURST" : "BLOOM"}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchSlow(true);
                }}
                onPointerUp={() => onTouchSlow(false)}
                onPointerCancel={() => onTouchSlow(false)}
                className={`flex h-16 w-16 touch-none flex-col items-center justify-center rounded-full border-2 backdrop-blur-md transition ${
                  hud.slowTimeActive
                    ? "border-violet-200 bg-violet-500/45 text-white"
                    : "border-violet-300/60 bg-violet-500/25 text-violet-100"
                }`}
              >
                <Clock className="h-5 w-5" />
                <span className="text-[9px] font-black">SLOW</span>
              </button>
              {!settings.autoFire && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onTouchFire(true);
                  }}
                  onPointerUp={() => onTouchFire(false)}
                  onPointerCancel={() => onTouchFire(false)}
                  className="flex h-16 w-16 touch-none flex-col items-center justify-center rounded-full border-2 border-teal-300/65 bg-teal-500/25 text-teal-100 backdrop-blur-md"
                >
                  <Crosshair className="h-5 w-5" />
                  <span className="text-[9px] font-black">FIRE</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
