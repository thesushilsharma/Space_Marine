"use client";

import { Home, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { SHIP_SKINS } from "@/lib/space-marine/constants";
import type {
  SpaceMarineHighScore,
  SpaceMarineRunSummary,
} from "@/types/space-marine";

interface SpaceMarineResultsModalProps {
  summary: SpaceMarineRunSummary;
  highScores: SpaceMarineHighScore[];
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export function SpaceMarineResultsModal({
  summary,
  highScores,
  onRestart,
  onQuitToTitle,
}: SpaceMarineResultsModalProps) {
  const isWin = summary.outcome === "win";

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1.25fr_0.85fr] gap-4">
        <div
          className={`rounded-3xl border bg-slate-950/92 p-5 sm:p-6 ${
            isWin
              ? "border-emerald-400/40 shadow-[0_0_55px_rgba(52,211,153,0.2)]"
              : "border-rose-400/30 shadow-[0_0_55px_rgba(244,63,94,0.16)]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div
                className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                  isWin ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {isWin ? "Sector Liberated" : "Mission Terminated"}
              </div>
              <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-white">
                {isWin ? "Victory — All 8 Waves Cleared!" : "Hull Destroyed"}
              </h2>
            </div>

            {summary.isNewBest && (
              <div className="flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1.5 text-xs font-black text-amber-200">
                <Sparkles className="h-3.5 w-3.5" />
                NEW FLEET RECORD!
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-500/15 to-emerald-500/15 px-4 py-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                Final Score
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums">
                {summary.score.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200/80">
                Best Score
              </div>
              <div className="font-mono text-xl font-black text-amber-300 tabular-nums">
                {summary.bestScore.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Wave Reached
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-cyan-300 tabular-nums">
                {summary.wave}/8
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Enemies Destroyed
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-rose-300 tabular-nums">
                {summary.enemiesDestroyed}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Asteroids Cleared
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-slate-200 tabular-nums">
                {summary.asteroidsCleared}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Bosses Defeated
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-amber-300 tabular-nums">
                {summary.bossesDefeated}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Peak Combo
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-emerald-300 tabular-nums">
                {summary.peakCombo}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Power-Ups / Time
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-fuchsia-300 tabular-nums">
                {summary.powerupsCollected} / {summary.duration}s
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3.5 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.4)] transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              PLAY AGAIN (R / ENTER)
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-xs font-bold text-slate-200 transition hover:border-cyan-300/45 hover:bg-white/10"
            >
              <Home className="h-4 w-4" />
              TITLE
            </button>
          </div>
        </div>

        {/* High Scores */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/20 bg-slate-950/92 p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
              <Trophy className="h-4 w-4 text-amber-300" />
              Fleet High Scores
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
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        Wave {rec.wave} • {rec.enemiesDestroyed} kills •{" "}
                        {rec.outcome}
                      </div>
                    </div>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full border border-white/40"
                    style={{
                      backgroundColor:
                        SHIP_SKINS[rec.skinId]?.cssPrimary ?? "#22e8ff",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] text-slate-400">
            Press <strong className="text-slate-200">Enter</strong> or{" "}
            <strong className="text-slate-200">R</strong> anytime on this screen
            to launch a new sortie immediately.
          </div>
        </div>
      </div>
    </div>
  );
}
