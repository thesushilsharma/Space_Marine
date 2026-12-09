"use client";

import { Clock, Flower2, Navigation, Sparkles } from "lucide-react";
import { formatPetalKey } from "@/lib/petal-storm/constants";
import type { PetalSettings } from "@/types/petal-storm";

interface PetalstormTutorialProps {
  settings: PetalSettings;
  isFirstPlay: boolean;
  onDismiss: () => void;
}

export function PetalstormTutorial({
  settings,
  isFirstPlay,
  onDismiss,
}: PetalstormTutorialProps) {
  const kb = settings.keyBindings;

  return (
    <div className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-teal-300/35 bg-slate-950/95 p-5 sm:p-6 shadow-[0_0_50px_rgba(94,234,212,0.2)]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-teal-300">
              {isFirstPlay ? "First-Flight Garden Briefing" : "How To Play"}
            </div>
            <h2 className="mt-0.5 text-2xl font-black text-white">
              Weave Through The Storm
            </h2>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
            4 Essentials
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-teal-400/25 bg-teal-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-teal-200">
              <Navigation className="h-4 w-4 text-teal-300" />
              1. 8-Way Flight & Pearl Hitbox
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Move with <strong>WASD / Arrows</strong>, Mouse, Gamepad, or Touch
              Stick. Only the tiny glowing <strong>Pearl Core</strong> at your
              ship&apos;s center takes hits!
            </p>
          </div>

          <div className="rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-violet-200">
              <Clock className="h-4 w-4 text-violet-300" />
              2. Bend Time & Graze
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Hold <strong>{formatPetalKey(kb.slowTime)} / Right-Click</strong>{" "}
              to slow bullet waves and sharpen movement. Skim close to
              projectiles to <strong>Graze</strong> for score & meter!
            </p>
          </div>

          <div className="rounded-2xl border border-pink-400/25 bg-pink-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-pink-200">
              <Sparkles className="h-4 w-4 text-pink-300" />
              3. Expressive Power-Ups
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Grab Bloom orbs (<strong>Pearl Lance</strong>,{" "}
              <strong>Bloom Drones</strong>, <strong>Shield Blossom</strong>) or
              press <strong>{formatPetalKey(kb.powerUp)}</strong> when charged
              to unleash a <strong>Storm-Clearing Burst</strong> that turns
              bullets into Pearls!
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-200">
              <Flower2 className="h-4 w-4 text-amber-300" />
              4. Petal-Winged Guardians
            </div>
            <p className="mt-1.5 text-xs text-slate-200/90 leading-relaxed">
              Each garden culminates in a multi-phase Guardian. Target their
              glowing <strong>Wing Core Weak Points</strong> for 2.2× damage &
              Pearl showers!
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-teal-300 to-pink-300 px-7 py-3 text-sm font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(94,234,212,0.4)] transition hover:brightness-110"
          >
            {isFirstPlay ? "BEGIN FLIGHT!" : "BACK"}
          </button>
        </div>
      </div>
    </div>
  );
}
