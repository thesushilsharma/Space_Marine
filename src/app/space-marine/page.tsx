"use client";

import dynamic from "next/dynamic";

const SpaceMarineGame = dynamic(
  () => import("@/components/space-marine/SpaceMarineGame"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-dvh w-screen items-center justify-center bg-void-marine text-cyan-200">
        <div className="text-center">
          <div className="text-3xl font-black tracking-wider text-white">
            SPACE MARINE
          </div>
          <div className="mt-2 animate-pulse text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/80">
            Initializing Starfield &amp; Tactical Systems...
          </div>
        </div>
      </div>
    ),
  },
);

export default function SpaceMarinePage() {
  return (
    <main className="h-dvh w-screen overflow-hidden bg-void-marine">
      <SpaceMarineGame />
    </main>
  );
}
