"use client";

import {
  ArrowRight,
  Award,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { GARDENS } from "@/lib/petal-storm/constants";
import type { PetalHighScore, StageRunStats } from "@/types/petal-storm";

interface PetalstormResultsModalProps {
  stats: StageRunStats;
  highScores: PetalHighScore[];
  hasNextGarden: boolean;
  onNextGarden: () => void;
  onRetryStage: () => void;
  onStageMap: () => void;
}

export function PetalstormResultsModal({
  stats,
  highScores,
  hasNextGarden,
  onNextGarden,
  onRetryStage,
  onStageMap,
}: PetalstormResultsModalProps) {
  const isVictory = stats.outcome === "victory";
  const isClear = stats.outcome === "stageClear";

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1.25fr_0.85fr] gap-4">
        <div
          className={`rounded-3xl border bg-slate-950/92 p-5 sm:p-6 ${
            isVictory || isClear
              ? "border-teal-300/40 shadow-[0_0_55px_rgba(94,234,212,0.2)]"
              : "border-rose-400/35 shadow-[0_0_55px_rgba(244,63,94,0.16)]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div
                className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                  isVictory || isClear ? "text-teal-300" : "text-rose-300"
                }`}
              >
                Garden {stats.gardenId} • {stats.gardenName}
              </div>
              <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-white">
                {isVictory
                  ? "All Nebula Gardens Harmonized!"
                  : isClear
                    ? "Guardian Vanquished!"
                    : "Flight Interrupted"}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {stats.isNewBest && (
                <div className="flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  NEW BEST!
                </div>
              )}
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-300/45 bg-teal-400/15 font-black text-2xl text-teal-200">
                {stats.rank}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-teal-400/25 bg-gradient-to-r from-teal-500/15 to-pink-500/15 px-4 py-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200">
                Score
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums">
                {stats.score.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200/80">
                Best Score
              </div>
              <div className="font-mono text-xl font-black text-amber-300 tabular-nums">
                {stats.bestScore.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Radiant Pearls
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-cyan-200 tabular-nums">
                {stats.pearls}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Clear Time
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-teal-300 tabular-nums">
                {stats.clearTime}s
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Bullet Grazes
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-fuchsia-300 tabular-nums">
                {stats.grazes}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Peak Combo
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-amber-300 tabular-nums">
                {stats.peakCombo}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Lives Remaining
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-rose-300 tabular-nums">
                {stats.livesRemaining}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Award className="h-3 w-3 text-amber-300" />
                Performance
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-white">
                Rank {stats.rank}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {(isClear || isVictory) && hasNextGarden && (
              <button
                type="button"
                onClick={onNextGarden}
                className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-300 to-pink-300 px-6 py-3.5 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_26px_rgba(94,234,212,0.4)] transition hover:brightness-110"
              >
                NEXT GARDEN (ENTER)
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onRetryStage}
              className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-black tracking-wider transition ${
                isClear && hasNextGarden
                  ? "border border-white/15 bg-white/5 text-slate-100 hover:border-teal-300/45"
                  : "flex-1 min-w-[180px] bg-gradient-to-r from-teal-300 to-pink-300 text-slate-950 shadow-[0_0_26px_rgba(94,234,212,0.4)] hover:brightness-110"
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              {isVictory ? "PLAY AGAIN" : "RETRY GARDEN (R)"}
            </button>

            <button
              type="button"
              onClick={onStageMap}
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-xs font-bold text-slate-200 transition hover:border-teal-300/45 hover:bg-white/10"
            >
              <Home className="h-4 w-4" />
              STAGE MAP
            </button>
          </div>
        </div>

        {/* High Scores */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/20 bg-slate-950/92 p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
              <Trophy className="h-4 w-4 text-amber-300" />
              Garden Records
            </div>

            <div className="mt-3 space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {highScores.slice(0, 7).map((rec, idx) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-mono font-bold text-white tabular-nums">
                        {rec.score.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Garden {rec.gardenId} • {rec.pearls} pearls • Rank{" "}
                        {rec.rank}
                      </div>
                    </div>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: GARDENS[rec.gardenId].cssAccent }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] text-slate-400">
            Clear all 3 Nebula Gardens in one campaign run for maximum Pearl
            Harmony rank!
          </div>
        </div>
      </div>
    </div>
  );
}
