"use client";

import {
  Flower2,
  HelpCircle,
  Lock,
  Play,
  Settings,
  Sparkles,
  Trophy,
} from "lucide-react";
import { ArcadeFooter, ArcadeHeader } from "@/components/arcade/ArcadeChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <div className="fixed inset-0 z-30 flex justify-center overflow-y-auto bg-background/45 p-3 sm:p-5 backdrop-blur-[2px]">
      <div className="apple-materialize my-auto mx-auto flex w-full max-w-5xl flex-col gap-3 sm:gap-4">
        <ArcadeHeader
          currentGame="petal-storm"
          modeLabel="3-Garden Campaign"
          muted={settings.muted}
          onToggleMute={onToggleMute}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_0.82fr] items-stretch">
          {/* Main Title & Progression Map */}
          <section className="apple-glass-panel flex flex-col justify-between rounded-3xl border border-teal-300/22 p-5 sm:p-7">
            <div>
              <Badge
                variant="secondary"
                className="border-pink-300/40 bg-pink-500/18 text-pink-100"
              >
                <Flower2 className="text-teal-300" />
                <span>Nebula Garden Bullet-Hell</span>
              </Badge>

              <h1 className="mt-3.5 bg-gradient-to-r from-teal-200 via-white to-pink-200 bg-clip-text text-[clamp(2.35rem,5.2vw,3.5rem)] leading-[1.02] font-black tracking-[-0.03em] text-transparent">
                PETALSTORM
              </h1>
              <p className="mt-2 max-w-lg text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Pilot a pearl-powered skiff through luminous nebula gardens.
                Bend time to thread dazzling bullet mandalas and shatter
                colossal petal-winged Guardians.
              </p>
            </div>

            {/* Cosmic Garden Progression Map / Stage Select */}
            <div className="mt-4">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
                      aria-pressed={active}
                      onClick={() => onSelectGarden(id)}
                      className={`apple-press relative flex flex-col items-start rounded-2xl border p-3 text-left ${
                        !unlocked
                          ? "border-white/8 bg-white/[0.02] opacity-50 cursor-not-allowed"
                          : active
                            ? `border-teal-300/80 bg-gradient-to-br ${g.cssBg} shadow-[inset_0_1px_0_oklch(1_0_0_/_0.2),0_0_22px_oklch(0.76_0.145_202_/_0.2)]`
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
                          <Lock className="size-3.5 text-slate-500" />
                        )}
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-foreground">
                        {g.name}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-300 leading-snug">
                        Guardian:{" "}
                        <strong className="text-foreground">
                          {g.guardianName}
                        </strong>
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {g.hazardLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty / Assist Selector */}
            <div className="mt-3.5">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Difficulty &amp; Assist Mode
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
                        aria-pressed={active}
                        onClick={() => onSelectDifficulty(diffId)}
                        className={`apple-press rounded-xl border px-3 py-2 text-left ${
                          active
                            ? "border-violet-300/80 bg-violet-500/20 text-foreground shadow-[inset_0_1px_0_oklch(1_0_0_/_0.18)]"
                            : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <div className="text-xs font-extrabold">{d.label}</div>
                        <div className="text-[10px] text-muted-foreground line-clamp-1">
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
              <Button
                type="button"
                size="lg"
                onClick={onLaunch}
                className="flex-1 min-w-[180px] bg-gradient-to-r from-teal-300 via-cyan-300 to-pink-300 text-slate-950 font-black tracking-wider shadow-[0_0_28px_oklch(0.76_0.145_202_/_0.4)] hover:brightness-110"
              >
                <Play data-icon="inline-start" className="fill-slate-950" />
                ENTER GARDEN {selectedGarden}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onOpenTutorial}
                className="px-4 text-xs sm:text-sm"
              >
                <HelpCircle
                  data-icon="inline-start"
                  className="text-teal-300"
                />
                HOW TO PLAY
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onOpenSettings}
                className="px-4 text-xs sm:text-sm"
              >
                <Settings data-icon="inline-start" className="text-pink-300" />
                SETTINGS
              </Button>
            </div>
          </section>

          {/* High Score Panel */}
          <aside className="apple-glass-panel flex flex-col justify-between rounded-3xl border border-amber-300/20 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                  <Trophy className="size-4 text-amber-300" />
                  Garden Records
                </div>
                <Badge
                  variant="secondary"
                  className="border-teal-300/30 bg-teal-400/10 text-teal-200 tabular-nums tracking-normal"
                >
                  {unlockedGarden}/3 Open
                </Badge>
              </div>

              <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  Best Score
                </span>
                <span className="font-mono text-xl font-black text-amber-300 tabular-nums">
                  {bestScore.toLocaleString()}
                </span>
              </div>

              <div className="mt-3 flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
                {highScores.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-muted-foreground">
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
                          className={`flex size-5 items-center justify-center rounded-full text-[10px] font-black tabular-nums ${
                            idx === 0
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-mono font-bold text-foreground tabular-nums">
                            {rec.score.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-muted-foreground tabular-nums">
                            Garden {rec.gardenId} • {rec.pearls} pearls • Rank{" "}
                            {rec.rank}
                          </div>
                        </div>
                      </div>
                      <span
                        className="size-3 rounded-full"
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
                <Sparkles className="size-3.5 text-teal-300" />
                Slow-Time &amp; Graze Tip
              </div>
              Hold <strong>Shift / Right-Click</strong> to bend time and reveal
              your pinpoint Pearl Hitbox. Grazing bullets refills Slow-Time
              &amp; charges your <strong>Storm Burst</strong>!
            </div>
          </aside>
        </div>

        <ArcadeFooter controlsHint="Move: WASD/Arrows or Mouse • Focus / Slow Time: Shift / Right-Click • Storm Burst: Space / E" />
      </div>
    </div>
  );
}
