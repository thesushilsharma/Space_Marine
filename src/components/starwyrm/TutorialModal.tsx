"use client";

import { AlertTriangle, Crown, Navigation, Scissors, Zap } from "lucide-react";
import { formatKeyLabel } from "@/lib/starwyrm/constants";
import type { GameSettings } from "@/types/starwyrm";

interface TutorialModalProps {
  settings: GameSettings;
  isFirstPlay: boolean;
  onDismiss: () => void;
}

export function TutorialModal({
  settings,
  isFirstPlay,
  onDismiss,
}: TutorialModalProps) {
  const boostKey = formatKeyLabel(settings.keyBindings.boost);

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-cyan-300/35 bg-slate-950/95 p-5 sm:p-6 shadow-[0_0_50px_rgba(34,211,238,0.2)]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-cyan-300">
              {isFirstPlay ? "First-Play Flight Briefing" : "How To Play"}
            </div>
            <h2 className="mt-0.5 text-2xl font-black text-white">
              Pilot Your Starwyrm
            </h2>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
            4 Quick Rules
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-cyan-200">
              <Navigation className="h-4 w-4 text-cyan-300" />
              1. Steer & Gorge
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Move your mouse, use <strong>WASD / Arrows</strong>, Left Stick,
              or the touch joystick. Eat motes, comets, asteroids, and glowing
              moons to grow longer and heavier.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-200">
              <Zap className="h-4 w-4 text-amber-300" />
              2. Boost Through Gaps
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Hold <strong>{boostKey} / Click / Touch Boost</strong> to surge
              forward, escape solar flares, or chip shards off large moons
              before you are big enough to swallow them whole.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-200">
              <Scissors className="h-4 w-4 text-emerald-300" />
              3. Sever Smaller Rivals
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Green-badged worms are shorter than you—ram their body to{" "}
              <strong>bite them in two</strong> and feast on their dropped
              bounty pearls! Avoid red <strong>⚠</strong> larger rivals.
            </p>
          </div>

          <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-rose-200">
              <AlertTriangle className="h-4 w-4 text-rose-300" />
              4. Hazards & Cosmic Crown
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Skim close to mines, flares, and black-hole eddies for{" "}
              <strong>Near Miss</strong> boost & points. Claim the{" "}
              <Crown className="inline h-3.5 w-3.5 text-amber-300" />{" "}
              <strong>Crown</strong> for 2× score!
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-7 py-3 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] transition hover:brightness-110"
          >
            {isFirstPlay ? "GOT IT — LAUNCH!" : "BACK"}
          </button>
        </div>
      </div>
    </div>
  );
}
