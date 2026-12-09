"use client";

import dynamic from "next/dynamic";

const StarwyrmGame = dynamic(
  () => import("@/components/starwyrm/StarwyrmGame"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-dvh w-screen items-center justify-center bg-[#050714] text-cyan-200">
        <div className="text-center">
          <div className="text-3xl font-black tracking-wider text-white">
            STARWYRM
          </div>
          <div className="mt-2 animate-pulse text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/80">
            Igniting Starfield Arena...
          </div>
        </div>
      </div>
    ),
  },
);

export default function Home() {
  return (
    <main className="h-dvh w-screen overflow-hidden bg-[#050714]">
      <StarwyrmGame />
    </main>
  );
}
