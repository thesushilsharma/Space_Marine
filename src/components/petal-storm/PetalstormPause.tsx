"use client";

import { Home, Play, RotateCcw, Settings } from "lucide-react";
import type { PetalHudSnapshot } from "@/types/petal-storm";

interface PetalstormPauseProps {
  hud: PetalHudSnapshot;
  onResume: () => void;
  onRetry: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export function PetalstormPause({
  hud,
  onResume,
  onRetry,
  onOpenSettings,
  onQuitToTitle,
}: PetalstormPauseProps) {
  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/72 p-4 backdrop-blur-md">
      <div className="my-auto w-full max-w-sm rounded-3xl border border-teal-300/30 bg-slate-950/92 p-6 shadow-[0_0_50px_rgba(94,234,212,0.2)]">
        <div className="text-center">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-teal-300">
            Garden {hud.gardenId} Paused
          </div>
          <h2 className="mt-1 text-3xl font-black text-white">Stillness</h2>
          <div className="mt-2 flex items-center justify-center gap-4 text-xs font-semibold text-slate-300 tabular-nums">
            <span>Score: {hud.score.toLocaleString()}</span>
            <span>Pearls: {hud.pearls}</span>
            <span>Lives: {hud.lives}</span>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-300 to-pink-300 px-5 py-3 text-sm font-black tracking-wider text-slate-950 transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            RESUME FLIGHT
          </button>

          <button
            type="button"
            onClick={onRetry}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-teal-300/40 hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4 text-amber-300" />
            RETRY GARDEN
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-teal-300/40 hover:bg-white/10"
          >
            <Settings className="h-4 w-4 text-pink-300" />
            SETTINGS & ASSIST
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-transparent px-5 py-2.5 text-xs font-bold text-slate-400 transition hover:border-rose-400/35 hover:text-rose-200"
          >
            <Home className="h-4 w-4" />
            STAGE MAP
          </button>
        </div>
      </div>
    </div>
  );
}
