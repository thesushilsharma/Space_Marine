"use client";

import {
  ArrowLeft,
  Flower2,
  HelpCircle,
  Lock,
  Play,
  Rocket,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { DIFFICULTIES, GARDENS } from "@/lib/petal-storm/constants";
import type {
  DifficultyId,
  GardenId,
  PetalHighScore,
  PetalSettings,
} from "@/types/petal-storm";

interface PetalstormTitleProps {
  settings: PetalSettings;
  selectedGarden: GardenId;
  unlockedGarden: GardenId;
  highScores: PetalHighScore[];
  onSelectGarden: (id: GardenId) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onLaunch: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function PetalstormTitle({
  settings,
  selectedGarden,
  unlockedGarden,
  highScores,
  onSelectGarden,
  onSelectDifficulty,
  onLaunch,
  onOpenTutorial,
  onOpenSettings,
  onToggleMute,
}: PetalstormTitleProps) {
  const bestScore = highScores[0]?.score ?? 0;

  return (
    <div className="fixed inset-0 z-30 flex justify-center overflow-y-auto bg-slate-950/48 p-3 sm:p-6 backdrop-blur-[2px]">
      <div className="my-auto mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1.4fr_0.82fr] items-stretch">
        {/* Main Title & Progression Map */}
        <div className="flex flex-col justify-between rounded-3xl border border-teal-300/25 bg-slate-950/85 p-5 sm:p-7 shadow-[0_0_60px_rgba(94,234,212,0.16)] backdrop-blur-xl">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-pink-300/35 bg-pink-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-pink-200">
                <Flower2 className="h-3.5 w-3.5 text-teal-300" />
                Nebula Garden Bullet-Hell
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-bold text-cyan-200 transition hover:border-cyan-300/60"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Starwyrm
                </Link>
                <Link
                  href="/space-marine"
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:border-emerald-300/60"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  Space Marine
                </Link>
                <button
                  type="button"
                  onClick={onToggleMute}
                  title={settings.muted ? "Unmute Audio" : "Mute Audio"}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:border-teal-300/50 hover:text-teal-200"
                >
                  {settings.muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <h1 className="mt-3 bg-gradient-to-r from-teal-200 via-white to-pink-200 bg-clip-text text-4xl sm:text-5xl font-black tracking-tight text-transparent">
              PETALSTORM
            </h1>
            <p className="mt-1.5 max-w-lg text-xs sm:text-sm text-slate-300 leading-relaxed">
              Pilot a pearl-powered skiff through luminous nebula gardens. Bend
              time to thread dazzling bullet mandalas and shatter colossal
              petal-winged Guardians.
            </p>
          </div>

          {/* Cosmic Garden Progression Map / Stage Select */}
          <div className="mt-4">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Cosmic Garden Progression Map
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {([1, 2, 3] as GardenId[]).map((id) => {
                const g = GARDENS[id];
                const unlocked = id <= unlockedGarden;
                const active = selectedGarden === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectGarden(id)}
                    className={`relative flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                      !unlocked
                        ? "border-white/8 bg-white/[0.02] opacity-50 cursor-not-allowed"
                        : active
                          ? `border-teal-300 bg-gradient-to-br ${g.cssBg} shadow-[0_0_22px_rgba(94,234,212,0.2)]`
                          : "border-white/12 bg-white/[0.03] hover:border-white/30"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className="text-[10px] font-black uppercase tracking-widest"
                        style={{ color: g.cssAccent }}
                      >
                        Garden {id}
                      </span>
                      {!unlocked && (
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-white">
                      {g.name}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-300 leading-snug">
                      Guardian:{" "}
                      <strong className="text-white">{g.guardianName}</strong>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {g.hazardLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty / Assist Selector */}
          <div className="mt-3.5">
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Difficulty & Assist Mode
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["breeze", "arcade", "tempest"] as DifficultyId[]).map(
                (diffId) => {
                  const d = DIFFICULTIES[diffId];
                  const active = settings.difficulty === diffId;
                  return (
                    <button
                      key={diffId}
                      type="button"
                      onClick={() => onSelectDifficulty(diffId)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? "border-violet-300 bg-violet-500/20 text-white"
                          : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                      }`}
                    >
                      <div className="text-xs font-extrabold">{d.label}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        {d.desc}
                      </div>
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onLaunch}
              className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-300 via-cyan-300 to-pink-300 px-6 py-3.5 text-base font-black tracking-wider text-slate-950 shadow-[0_0_28px_rgba(94,234,212,0.45)] transition hover:scale-[1.015] hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              ENTER GARDEN {selectedGarden}
            </button>
            <button
              type="button"
              onClick={onOpenTutorial}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-xs sm:text-sm font-bold text-slate-100 transition hover:border-teal-300/45 hover:bg-white/10"
            >
              <HelpCircle className="h-4 w-4 text-teal-300" />
              HOW TO PLAY
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-xs sm:text-sm font-bold text-slate-100 transition hover:border-teal-300/45 hover:bg-white/10"
            >
              <Settings className="h-4 w-4 text-pink-300" />
              SETTINGS
            </button>
          </div>
        </div>

        {/* High Score Panel */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/20 bg-slate-950/85 p-5 backdrop-blur-xl">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                <Trophy className="h-4 w-4 text-amber-300" />
                Garden Records
              </div>
              <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-200">
                {unlockedGarden}/3 Open
              </span>
            </div>

            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">
                Best Score
              </span>
              <span className="font-mono text-xl font-black text-amber-300 tabular-nums">
                {bestScore.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {highScores.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
                  No flights recorded yet. Clear Garden 1 to unlock Garden 2!
                </div>
              ) : (
                highScores.slice(0, 6).map((rec, idx) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.025] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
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
                      style={{
                        backgroundColor: GARDENS[rec.gardenId].cssAccent,
                      }}
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3 text-[11px] text-violet-100/90 leading-relaxed">
            <div className="flex items-center gap-1.5 font-extrabold text-pink-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              Slow-Time & Graze Tip
            </div>
            Hold <strong>Shift / Right-Click</strong> to bend time and reveal
            your pinpoint Pearl Hitbox. Grazing bullets refills Slow-Time &
            charges your <strong>Storm Burst</strong>!
          </div>
        </div>
      </div>
    </div>
  );
}
