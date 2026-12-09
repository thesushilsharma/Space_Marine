"use client";

import { ArrowLeft } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";

const GameCanvas = dynamic(() => import("@/components/game/GameCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center min-h-[520px]">
      <div className="text-center">
        <div className="text-2xl font-bold mb-4">Loading Space Marine...</div>
        <div className="animate-pulse text-sm opacity-70">
          Initializing physics engine...
        </div>
      </div>
    </div>
  ),
});

export default function SpaceMarinePage() {
  return (
    <main className="h-dvh w-screen overflow-y-auto bg-[#000010] text-[#00ffcc] font-mono flex flex-col items-center justify-center p-4 gap-3">
      <div className="w-full max-w-[820px] flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#00ffcc44] bg-[#001422]/80 px-3 py-1.5 text-xs font-bold text-[#00ffcc] transition hover:border-[#00ffcc] hover:bg-[#00ffcc1a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Starwyrm
        </Link>
        <span className="text-[11px] tracking-[0.2em] text-[#00ffcc88] uppercase">
          Space Marine • Void Shooter
        </span>
      </div>
      <GameCanvas />
    </main>
  );
}
