"use client";

import {
  Crown,
  Home,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Sparkles,
  Trophy,
} from "lucide-react";
import { SKINS } from "@/lib/starwyrm/constants";
import type { HighScoreRecord, RunSummary } from "@/types/starwyrm";

interface ResultsModalProps {
  summary: RunSummary;
  highScores: HighScoreRecord[];
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export function ResultsModal({
  summary,
  highScores,
  onRestart,
  onQuitToTitle,
}: ResultsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1.25fr_0.85fr] gap-4">
        {/* Run Summary */}
        <div className="rounded-3xl border border-rose-400/30 bg-slate-950/92 p-5 sm:p-6 shadow-[0_0_55px_rgba(244,63,94,0.16)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-300">
                Run Complete
              </div>
              <h2 className="mt-0.5 text-2xl sm:text-3xl font-black text-white">
                {summary.isNewBestScore
                  ? "Legendary Run!"
                  : "Starlight Shattered"}
              </h2>
              <p className="mt-1 text-xs font-semibold text-rose-200/90">
                {summary.causeOfDeath}
              </p>
            </div>

            {summary.isNewBestScore && (
              <div className="flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1.5 text-xs font-black text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.35)]">
                <Sparkles className="h-3.5 w-3.5" />
                NEW BEST SCORE!
              </div>
            )}
          </div>

          {/* Score Hero */}
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 px-4 py-3">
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

          {/* Required Stats Grid */}
          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Length
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-cyan-300 tabular-nums">
                {summary.length}
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Best: {summary.bestLength}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Mass Devoured
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-emerald-300 tabular-nums">
                {summary.mass.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Duration: {summary.duration}s
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Scissors className="h-3 w-3 text-rose-300" />
                Bounty Captures
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-rose-300 tabular-nums">
                {summary.bountyCaptures}
              </div>
              <div className="text-[10px] text-slate-400">Rivals severed</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Crown className="h-3 w-3 text-amber-300" />
                Crown Time
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-amber-300 tabular-nums">
                {summary.crownTime}s
              </div>
              <div className="text-[10px] text-slate-400">2× score reign</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <ShieldAlert className="h-3 w-3 text-fuchsia-300" />
                Hazards Survived
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-fuchsia-300 tabular-nums">
                {summary.hazardsSurvived}
              </div>
              <div className="text-[10px] text-slate-400">
                Peak Intensity {summary.peakIntensity}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Best Length
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-white tabular-nums">
                {summary.bestLength}
              </div>
              <div className="text-[10px] text-amber-300">
                {summary.isNewBestLength ? "New Length Record!" : "Longest Run"}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-6 py-3.5 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.4)] transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              INSTANT RESTART (R / ENTER)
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

        {/* High Score Panel */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/20 bg-slate-950/92 p-5 shadow-xl">
          <div>
            <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
              <Trophy className="h-4 w-4 text-amber-300" />
              High Scores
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
                        Len {rec.length} • {rec.bountyCaptures} bites •{" "}
                        {rec.hazardsSurvived} haz
                      </div>
                    </div>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full border border-white/40"
                    style={{
                      backgroundColor:
                        SKINS[rec.skinId]?.cssPrimary ?? "#22e8ff",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] text-slate-400">
            Press <strong className="text-slate-200">Enter</strong> or{" "}
            <strong className="text-slate-200">R</strong> anytime on this screen
            to launch right back into the arena.
          </div>
        </div>
      </div>
    </div>
  );
}
