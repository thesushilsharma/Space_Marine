"use client";

import {
  ArrowUpRight,
  Flower2,
  Gamepad2,
  Rocket,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ArcadeGameId = "starwyrm" | "space-marine" | "petal-storm";

interface ArcadeGameEntry {
  id: ArcadeGameId;
  href: string;
  label: string;
  icon: typeof Sparkles;
  idleClass: string;
  activeIconClass: string;
}

const ARCADE_GAMES: ArcadeGameEntry[] = [
  {
    id: "starwyrm",
    href: "/",
    label: "Starwyrm",
    icon: Sparkles,
    idleClass:
      "border-cyan-300/65 bg-cyan-400/24 text-white shadow-[inset_0_1px_0_oklch(1_0_0_/_0.22),0_0_16px_oklch(0.76_0.145_202_/_0.22)] hover:border-cyan-200 hover:bg-cyan-400/38",
    activeIconClass: "text-cyan-600",
  },
  {
    id: "space-marine",
    href: "/space-marine",
    label: "Space Marine",
    icon: Rocket,
    idleClass:
      "border-emerald-300/65 bg-emerald-400/24 text-white shadow-[inset_0_1px_0_oklch(1_0_0_/_0.22),0_0_16px_oklch(0.76_0.16_158_/_0.22)] hover:border-emerald-200 hover:bg-emerald-400/38",
    activeIconClass: "text-emerald-600",
  },
  {
    id: "petal-storm",
    href: "/petal-storm",
    label: "Petalstorm",
    icon: Flower2,
    idleClass:
      "border-pink-300/65 bg-pink-400/24 text-white shadow-[inset_0_1px_0_oklch(1_0_0_/_0.22),0_0_16px_oklch(0.75_0.17_345_/_0.22)] hover:border-pink-200 hover:bg-pink-400/38",
    activeIconClass: "text-pink-600",
  },
];

interface ArcadeHeaderProps {
  currentGame: ArcadeGameId;
  modeLabel: string;
  muted: boolean;
  onToggleMute: () => void;
}

export function ArcadeHeader({
  currentGame,
  modeLabel,
  muted,
  onToggleMute,
}: ArcadeHeaderProps) {
  return (
    <header className="apple-glass-hud flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/18 px-3.5 py-2.5 sm:px-4">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white shadow-[inset_0_1px_0_oklch(1_0_0_/_0.22)]">
          <Gamepad2 className="size-4" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-[0.16em] text-white">
            Cosmic Arcade
          </span>
          <Badge
            variant="secondary"
            className="hidden sm:inline-flex border-white/20 bg-white/10 text-[10px] tracking-[0.14em] text-slate-100"
          >
            {modeLabel}
          </Badge>
        </div>
      </div>

      <nav
        aria-label="Arcade games switcher"
        className="flex flex-wrap items-center gap-1.5"
      >
        {ARCADE_GAMES.map((game) => {
          const Icon = game.icon;
          const isCurrent = game.id === currentGame;

          if (isCurrent) {
            return (
              <span
                key={game.id}
                aria-current="page"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/75 bg-white px-3 text-xs font-extrabold text-slate-950 shadow-[0_2px_14px_oklch(1_0_0_/_0.25)] select-none"
              >
                <Icon
                  className={`size-3.5 ${game.activeIconClass}`}
                  aria-hidden="true"
                />
                <span>{game.label}</span>
              </span>
            );
          }

          return (
            <Button
              key={game.id}
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={game.href} />}
              className={`font-bold ${game.idleClass}`}
            >
              <Icon data-icon="inline-start" />
              <span>{game.label}</span>
              <ArrowUpRight data-icon="inline-end" className="opacity-85" />
            </Button>
          );
        })}

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onToggleMute}
          aria-pressed={!muted}
          aria-label={muted ? "Unmute Audio" : "Mute Audio"}
          title={muted ? "Unmute Audio" : "Mute Audio"}
          className="ml-0.5 border-white/25 bg-white/10 text-white hover:border-white/45 hover:bg-white/20"
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
      </nav>
    </header>
  );
}

interface ArcadeFooterProps {
  controlsHint: string;
}

export function ArcadeFooter({ controlsHint }: ArcadeFooterProps) {
  return (
    <footer className="apple-glass-hud flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/16 px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-slate-200/90">
        <span className="font-semibold text-white">Sushil Sharma</span>
        <span className="text-white/30" aria-hidden="true">
          •
        </span>
        <span className="text-[11px] text-slate-300">{controlsHint}</span>
      </div>

      <div className="flex items-center gap-2">
        <a
          href="https://github.com/thesushilsharma/Space_Marine"
          target="_blank"
          rel="noreferrer"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "border-white/25 bg-white/10 font-bold text-white hover:border-white/45 hover:bg-white/20",
          )}
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            data-icon="inline-start"
            aria-hidden="true"
          >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
          <span>GitHub</span>
          <ArrowUpRight data-icon="inline-end" className="opacity-80" />
        </a>

        <a
          href="https://www.linkedin.com/in/thesushilsharma"
          target="_blank"
          rel="noreferrer"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "border-sky-300/45 bg-sky-400/20 font-bold text-white hover:border-sky-200 hover:bg-sky-400/32",
          )}
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            data-icon="inline-start"
            aria-hidden="true"
          >
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14Zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75ZM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68Zm1.39 9.94v-8.37H5.5v8.37h2.77Z" />
          </svg>
          <span>LinkedIn</span>
          <ArrowUpRight data-icon="inline-end" className="opacity-80" />
        </a>
      </div>
    </footer>
  );
}
