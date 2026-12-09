"use client";

import dynamic from "next/dynamic";

const PetalstormGame = dynamic(
  () => import("@/components/petal-storm/PetalstormGame"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-dvh w-screen items-center justify-center bg-void-petal text-teal-200">
        <div className="text-center">
          <div className="text-3xl font-black tracking-wider text-white">
            PETALSTORM
          </div>
          <div className="mt-2 animate-pulse text-xs font-semibold uppercase tracking-[0.22em] text-teal-300/80">
            Blooming Nebula Gardens...
          </div>
        </div>
      </div>
    ),
  },
);

export default function PetalstormPage() {
  return (
    <main className="h-dvh w-screen overflow-hidden bg-void-petal">
      <PetalstormGame />
    </main>
  );
}
