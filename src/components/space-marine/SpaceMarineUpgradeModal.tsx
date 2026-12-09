"use client";

import { AlertTriangle, ArrowRight, Wrench } from "lucide-react";
import { UPG_DEFS } from "@/lib/game-constants";
import type { SpaceMarineHudSnapshot } from "@/types/space-marine";

interface SpaceMarineUpgradeModalProps {
  hud: SpaceMarineHudSnapshot;
  onBuyUpgrade: (key: string) => void;
  onNextWave: () => void;
}

export function SpaceMarineUpgradeModal({
  hud,
  onBuyUpgrade,
  onNextWave,
}: SpaceMarineUpgradeModalProps) {
  const nextWave = hud.wave + 1;
  const bossIncoming = nextWave % 3 === 0 || nextWave === hud.maxWaves;

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-lg rounded-3xl border border-cyan-300/35 bg-slate-950/94 p-5 sm:p-6 shadow-[0_0_55px_rgba(34,211,238,0.22)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              <Wrench className="h-3.5 w-3.5" />
              Hangar Bay • Wave {hud.wave} Cleared
            </div>
            <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-white">
              Ship Upgrades
            </h2>
          </div>

          <div className="rounded-2xl border border-amber-300/35 bg-amber-400/15 px-3.5 py-2 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
              Available Score
            </div>
            <div className="font-mono text-xl font-black text-amber-300 tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
        </div>

        {bossIncoming && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-2 text-xs font-extrabold text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            WARNING: DREADNOUGHT BOSS DETECTED IN WAVE {nextWave}
          </div>
        )}

        <div className="mt-4 space-y-2">
          {UPG_DEFS.map((u) => {
            const cur = hud.upgrades[u.key] ?? 0;
            const maxed = cur >= u.max;
            const cost = u.cost * (cur + 1);
            const canAfford = !maxed && hud.score >= cost;
            return (
              <button
                key={u.key}
                type="button"
                disabled={!canAfford}
                onClick={() => onBuyUpgrade(u.key)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  maxed
                    ? "border-emerald-400/30 bg-emerald-500/10 opacity-75 cursor-default"
                    : canAfford
                      ? "border-cyan-400/35 bg-cyan-500/10 hover:border-cyan-300 hover:bg-cyan-500/20"
                      : "border-white/10 bg-white/[0.025] opacity-50 cursor-not-allowed"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {u.name}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                      Lv {cur}/{u.max}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{u.desc}</div>
                </div>
                <div className="ml-3 shrink-0 font-mono text-sm font-black">
                  {maxed ? (
                    <span className="text-emerald-300">MAXED</span>
                  ) : (
                    <span
                      className={
                        canAfford ? "text-amber-300" : "text-slate-500"
                      }
                    >
                      {cost} pts
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNextWave}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3.5 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] transition hover:brightness-110"
        >
          LAUNCH WAVE {nextWave} (ENTER)
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
