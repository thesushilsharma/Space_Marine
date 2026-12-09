"use client";

import { Bomb, Crosshair, Navigation, Shield, Zap } from "lucide-react";
import { formatSmKey } from "@/lib/space-marine/constants";
import type { SpaceMarineSettings } from "@/types/space-marine";

interface SpaceMarineTutorialProps {
  settings: SpaceMarineSettings;
  isFirstPlay: boolean;
  onDismiss: () => void;
}

export function SpaceMarineTutorial({
  settings,
  isFirstPlay,
  onDismiss,
}: SpaceMarineTutorialProps) {
  const kb = settings.keyBindings;

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-cyan-300/35 bg-slate-950/95 p-5 sm:p-6 shadow-[0_0_50px_rgba(34,211,238,0.2)]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-cyan-300">
              {isFirstPlay ? "First-Sortie Tactical Briefing" : "How To Play"}
            </div>
            <h2 className="mt-0.5 text-2xl font-black text-white">
              Space Marine Controls
            </h2>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
            8 Waves
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-cyan-200">
              <Navigation className="h-4 w-4 text-cyan-300" />
              1. Flight & Aim
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Thrust with <strong>{formatSmKey(kb.thrust)}</strong>, rotate with{" "}
              <strong>
                {formatSmKey(kb.turnLeft)}/{formatSmKey(kb.turnRight)}
              </strong>{" "}
              or aim directly with your <strong>Mouse</strong>, Gamepad, or
              Touch Stick.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-200">
              <Crosshair className="h-4 w-4 text-amber-300" />
              2. Fire & Graze
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Hold <strong>Click / {formatSmKey(kb.fire)}</strong> to fire
              plasma bolts. Skimming close to enemy bullets triggers{" "}
              <strong>GRAZE</strong> for bonus points & PWR energy!
            </p>
          </div>

          <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-rose-200">
              <Bomb className="h-4 w-4 text-rose-300" />
              3. Dash & Smart Bomb
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Press <strong>{formatSmKey(kb.boost)}</strong> to Boost Dash
              through tight barrages, and{" "}
              <strong>{formatSmKey(kb.bomb)}</strong> to detonate a Smart Bomb
              that clears nearby foes & enemy bullets.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-200">
              <Shield className="h-4 w-4 text-emerald-300" />
              4. Hangar & Dreadnoughts
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Collect floating power-up orbs (
              <Zap className="inline h-3 w-3 text-amber-300" /> Shield, Rapid
              Fire, Tri-Shot, Time Slow, Magnet) and spend Score between waves
              on permanent ship upgrades!
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-7 py-3 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] transition hover:brightness-110"
          >
            {isFirstPlay ? "LAUNCH SORTIE!" : "BACK"}
          </button>
        </div>
      </div>
    </div>
  );
}
