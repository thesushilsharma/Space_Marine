"use client";

import {
  Crown,
  Flower2,
  HelpCircle,
  Play,
  Rocket,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { SKINS } from "@/lib/starwyrm/constants";
import type { GameSettings, HighScoreRecord, SkinId } from "@/types/starwyrm";

interface TitleOverlayProps {
  settings: GameSettings;
  highScores: HighScoreRecord[];
  bestLength: number;
  onStartRun: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
  onSelectSkin: (skinId: SkinId) => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  settings,
  highScores,
  bestLength,
  onStartRun,
  onOpenTutorial,
  onOpenSettings,
  onSelectSkin,
  onToggleMute,
}: TitleOverlayProps) {
  const bestScore = highScores[0]?.score ?? 0;

  return (
    <div className="fixed inset-0 z-30 flex justify-center overflow-y-auto bg-slate-950/45 p-3 sm:p-6 backdrop-blur-[2px]">
      <div className="my-auto mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1.35fr_0.85fr] items-stretch">
        {/* Main Title Card */}
        <div className="relative flex flex-col justify-between rounded-3xl border border-cyan-300/25 bg-slate-950/82 p-5 sm:p-7 shadow-[0_0_60px_rgba(34,211,238,0.16)] backdrop-blur-xl">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-fuchsia-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Cosmic Arcade Arena
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href="/space-marine"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-500/20"
                >
                  <Rocket className="h-3.5 w-3.5 text-emerald-300" />
                  Space Marine
                </Link>
                <Link
                  href="/petal-storm"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/35 bg-pink-500/10 px-2.5 py-1.5 text-xs font-bold text-pink-200 transition hover:border-pink-300/60 hover:bg-pink-500/20"
                >
                  <Flower2 className="h-3.5 w-3.5 text-pink-300" />
                  Petalstorm
                </Link>
                <button
                  type="button"
                  onClick={onToggleMute}
                  title={settings.muted ? "Unmute Audio" : "Mute Audio"}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-300"
                >
                  {settings.muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <h1 className="mt-3 bg-gradient-to-r from-cyan-200 via-white to-amber-200 bg-clip-text text-4xl sm:text-6xl font-black tracking-tight text-transparent drop-shadow-[0_4px_24px_rgba(34,211,238,0.35)]">
              STARWYRM
            </h1>
            <p className="mt-1.5 max-w-lg text-xs sm:text-sm text-slate-300 leading-relaxed">
              Pilot a radiant cosmic worm through a perilous starfield. Devour
              celestial bodies, sever smaller rivals in two, and steal the{" "}
              <span className="font-bold text-amber-300">Cosmic Crown</span>.
            </p>
          </div>

          {/* Skin Selector */}
          <div className="mt-4">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Select Wyrm Lineage
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(SKINS) as SkinId[]).map((id) => {
                const skin = SKINS[id];
                const active = settings.skinId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectSkin(id)}
                    className={`group flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${
                      active
                        ? "border-cyan-300 bg-cyan-400/15 shadow-[0_0_20px_rgba(34,211,238,0.22)]"
                        : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-4 w-4 rounded-full border border-white/60 shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #ffffff, ${skin.cssPrimary})`,
                        }}
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-white/40"
                        style={{ backgroundColor: skin.cssAccent }}
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-extrabold text-white">
                      {skin.name}
                    </div>
                    <div className="text-[10px] leading-tight text-slate-400 line-clamp-2">
                      {skin.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartRun}
              className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 px-6 py-3.5 text-base font-black tracking-wider text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.45)] transition hover:scale-[1.015] hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              LAUNCH RUN
            </button>
            <button
              type="button"
              onClick={onOpenTutorial}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-xs sm:text-sm font-bold text-slate-100 transition hover:border-cyan-300/45 hover:bg-white/10"
            >
              <HelpCircle className="h-4 w-4 text-cyan-300" />
              HOW TO PLAY
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-xs sm:text-sm font-bold text-slate-100 transition hover:border-cyan-300/45 hover:bg-white/10"
            >
              <Settings className="h-4 w-4 text-fuchsia-300" />
              SETTINGS
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
            <span>Steer: Mouse, WASD/Arrows, Gamepad, or Touch Stick</span>
            <span>Boost: Space / Shift / Click / Touch</span>
          </div>
        </div>

        {/* High Score Panel */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/20 bg-slate-950/82 p-5 shadow-[0_0_40px_rgba(251,191,36,0.08)] backdrop-blur-xl">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                <Trophy className="h-4 w-4 text-amber-300" />
                Galaxy Records
              </div>
              <div className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 tabular-nums">
                Best Len: {bestLength}
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">
                Top Score
              </span>
              <span className="font-mono text-xl font-black text-amber-300 tabular-nums">
                {bestScore.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {highScores.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
                  No runs logged yet. Launch your first Starwyrm run to claim
                  the Galaxy Record!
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
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          Len {rec.length} • {rec.bountyCaptures} bites •{" "}
                          {rec.crownTime}s crown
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
                ))
              )}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-3 text-[11px] text-cyan-100/90 leading-relaxed">
            <div className="flex items-center gap-1.5 font-extrabold text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              Bounty-Crown Tip
            </div>
            Surpass the leader or bite the crowned rival in two to steal the{" "}
            <strong className="text-amber-200">2× Score Crown</strong>!
          </div>
        </div>
      </div>
    </div>
  );
}
