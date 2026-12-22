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
} from "lucide-react";
import { GameModeBar } from "@/components/arcade/GameModeBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <div className="fixed inset-0 z-30 flex justify-center overflow-y-auto bg-background/45 p-3 sm:p-6 backdrop-blur-[2px]">
      <div className="apple-materialize my-auto mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1.35fr_0.85fr] items-stretch">
        {/* Main Title Card */}
        <section className="apple-glass-panel relative flex flex-col justify-between rounded-3xl border border-cyan-300/22 p-5 sm:p-7">
          <div>
            <GameModeBar
              badgeLabel="Cosmic Arcade Arena"
              badgeIcon={<Sparkles className="text-amber-300" />}
              badgeClassName="border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-200"
              siblings={[
                {
                  href: "/space-marine",
                  label: "Space Marine",
                  icon: (
                    <Rocket
                      data-icon="inline-start"
                      className="text-emerald-300"
                    />
                  ),
                  toneClass:
                    "border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:border-emerald-300/60 hover:bg-emerald-500/20",
                },
                {
                  href: "/petal-storm",
                  label: "Petalstorm",
                  icon: (
                    <Flower2
                      data-icon="inline-start"
                      className="text-pink-300"
                    />
                  ),
                  toneClass:
                    "border-pink-400/35 bg-pink-500/10 text-pink-200 hover:border-pink-300/60 hover:bg-pink-500/20",
                },
              ]}
              muted={settings.muted}
              onToggleMute={onToggleMute}
            />

            <h1 className="mt-4 bg-gradient-to-r from-cyan-200 via-white to-amber-200 bg-clip-text text-[clamp(2.5rem,5.5vw,3.75rem)] leading-[1.02] font-black tracking-[-0.03em] text-transparent">
              STARWYRM
            </h1>
            <p className="mt-2 max-w-lg text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Pilot a radiant cosmic worm through a perilous starfield. Devour
              celestial bodies, sever smaller rivals in two, and steal the{" "}
              <span className="font-bold text-amber-300">Cosmic Crown</span>.
            </p>
          </div>

          {/* Skin Selector */}
          <div className="mt-5">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
                    aria-pressed={active}
                    onClick={() => onSelectSkin(id)}
                    className={`apple-press group flex flex-col items-start rounded-2xl border p-2.5 text-left ${
                      active
                        ? "border-cyan-300/80 bg-cyan-400/15 shadow-[inset_0_1px_0_oklch(1_0_0_/_0.2),0_0_20px_oklch(0.76_0.145_202_/_0.22)]"
                        : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-4 rounded-full border border-white/60 shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #ffffff, ${skin.cssPrimary})`,
                        }}
                      />
                      <span
                        className="size-3 rounded-full border border-white/40"
                        style={{ backgroundColor: skin.cssAccent }}
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-extrabold text-foreground">
                      {skin.name}
                    </div>
                    <div className="text-[10px] leading-tight text-muted-foreground line-clamp-2">
                      {skin.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              size="lg"
              onClick={onStartRun}
              className="flex-1 min-w-[180px] bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 text-slate-950 font-black tracking-wider shadow-[0_0_28px_oklch(0.76_0.145_202_/_0.4)] hover:brightness-110"
            >
              <Play data-icon="inline-start" className="fill-slate-950" />
              LAUNCH RUN
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onOpenTutorial}
              className="px-4 text-xs sm:text-sm"
            >
              <HelpCircle data-icon="inline-start" className="text-cyan-300" />
              HOW TO PLAY
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onOpenSettings}
              className="px-4 text-xs sm:text-sm"
            >
              <Settings data-icon="inline-start" className="text-fuchsia-300" />
              SETTINGS
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-muted-foreground">
            <span>Steer: Mouse, WASD/Arrows, Gamepad, or Touch Stick</span>
            <span>Boost: Space / Shift / Click / Touch</span>
          </div>
        </section>

        {/* High Score Panel */}
        <aside className="apple-glass-panel flex flex-col justify-between rounded-3xl border border-amber-300/20 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                <Trophy className="size-4 text-amber-300" />
                Galaxy Records
              </div>
              <Badge
                variant="secondary"
                className="border-amber-300/30 bg-amber-400/10 text-amber-200 tabular-nums tracking-normal"
              >
                Best Len: {bestLength}
              </Badge>
            </div>

            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                Top Score
              </span>
              <span className="font-mono text-xl font-black text-amber-300 tabular-nums">
                {bestScore.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
              {highScores.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-muted-foreground">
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
                          Len {rec.length} • {rec.bountyCaptures} bites •{" "}
                          {rec.crownTime}s crown
                        </div>
                      </div>
                    </div>
                    <span
                      className="size-3 rounded-full border border-white/40"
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
              <Crown className="size-3.5 text-amber-300" />
              Bounty-Crown Tip
            </div>
            Surpass the leader or bite the crowned rival in two to steal the{" "}
            <strong className="text-amber-200">2× Score Crown</strong>!
          </div>
        </aside>
      </div>
    </div>
  );
}
