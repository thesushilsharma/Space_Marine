"use client";

import { Home, Play, RotateCcw, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SpaceMarineHudSnapshot } from "@/types/space-marine";

interface SpaceMarinePauseProps {
  hud: SpaceMarineHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export function SpaceMarinePause({
  hud,
  onResume,
  onRestart,
  onOpenSettings,
  onQuitToTitle,
}: SpaceMarinePauseProps) {
  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-background/72 p-4 backdrop-blur-md">
      <div className="apple-glass-panel apple-materialize my-auto w-full max-w-sm rounded-3xl border border-cyan-300/30 p-6">
        <div className="text-center">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">
            Mission Paused
          </div>
          <h2 className="mt-1 text-3xl font-black tracking-[-0.02em] text-foreground">
            Hold Formation
          </h2>
          <div className="mt-2 flex items-center justify-center gap-4 text-xs font-semibold text-slate-300 tabular-nums">
            <span>Score: {hud.score.toLocaleString()}</span>
            <span>
              Wave: {hud.wave}/{hud.maxWaves}
            </span>
            <span>Lives: {hud.lives}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <Button
            type="button"
            size="lg"
            onClick={onResume}
            className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 font-black tracking-wider text-slate-950 hover:brightness-110"
          >
            <Play data-icon="inline-start" className="fill-slate-950" />
            RESUME MISSION
          </Button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onRestart}
            className="w-full rounded-2xl font-bold"
          >
            <RotateCcw data-icon="inline-start" className="text-amber-300" />
            RESTART MISSION
          </Button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onOpenSettings}
            className="w-full rounded-2xl font-bold"
          >
            <Settings data-icon="inline-start" className="text-fuchsia-300" />
            SETTINGS &amp; CONTROLS
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="default"
            onClick={onQuitToTitle}
            className="w-full rounded-2xl text-xs font-bold hover:text-rose-200"
          >
            <Home data-icon="inline-start" />
            TITLE SCREEN
          </Button>
        </div>
      </div>
    </div>
  );
}
