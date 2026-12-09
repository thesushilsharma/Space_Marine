"use client";

import { RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_SM_SETTINGS, formatSmKey } from "@/lib/space-marine/constants";
import type {
  SpaceMarineKeyBindings,
  SpaceMarineSettings,
} from "@/types/space-marine";

interface SpaceMarineSettingsProps {
  settings: SpaceMarineSettings;
  onChange: (next: SpaceMarineSettings) => void;
  onClose: () => void;
  onReplayTutorial: () => void;
}

const BIND_ITEMS: Array<{ key: keyof SpaceMarineKeyBindings; label: string }> =
  [
    { key: "thrust", label: "Thrust" },
    { key: "reverse", label: "Reverse" },
    { key: "turnLeft", label: "Turn Left" },
    { key: "turnRight", label: "Turn Right" },
    { key: "fire", label: "Fire" },
    { key: "boost", label: "Boost Dash" },
    { key: "bomb", label: "Smart Bomb" },
    { key: "pause", label: "Pause" },
  ];

export function SpaceMarineSettingsModal({
  settings,
  onChange,
  onClose,
  onReplayTutorial,
}: SpaceMarineSettingsProps) {
  const [listening, setListening] = useState<
    keyof SpaceMarineKeyBindings | null
  >(null);

  useEffect(() => {
    if (!listening) return;
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape" && listening !== "pause") {
        setListening(null);
        return;
      }
      onChange({
        ...settings,
        keyBindings: {
          ...settings.keyBindings,
          [listening]: e.code,
        },
      });
      setListening(null);
    };
    window.addEventListener("keydown", handleKey, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKey, { capture: true });
  }, [listening, settings, onChange]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-3xl border border-cyan-300/30 bg-slate-950/95 shadow-[0_0_60px_rgba(34,211,238,0.2)]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              Preferences & Accessibility
            </div>
            <h2 className="text-xl font-black text-white">
              Space Marine Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 transition hover:border-cyan-300/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Audio */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400">
                Audio
              </h3>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) =>
                    onChange({ ...settings, muted: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
                Mute All
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Master</span>
                  <span className="font-mono">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      masterVolume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Music</span>
                  <span className="font-mono">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      musicVolume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>SFX</span>
                  <span className="font-mono">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      sfxVolume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>
          </section>

          {/* Controls */}
          <section className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400">
              Controls & Display
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-semibold text-slate-200">
                  Mouse Cursor Aim
                </span>
                <input
                  type="checkbox"
                  checked={settings.mouseAim}
                  onChange={(e) =>
                    onChange({ ...settings, mouseAim: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">
                  Touch Controls
                </span>
                <select
                  value={settings.showTouchControls}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      showTouchControls: e.target
                        .value as SpaceMarineSettings["showTouchControls"],
                    })
                  }
                  className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  <option value="auto">Auto (Touch Devices)</option>
                  <option value="always">Always Show</option>
                  <option value="off">Off</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-semibold text-slate-200">
                  High-Contrast Enemy Shots
                </span>
                <input
                  type="checkbox"
                  checked={settings.highContrastBullets}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      highContrastBullets: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-semibold text-slate-200">
                  Show Radar Minimap
                </span>
                <input
                  type="checkbox"
                  checked={settings.showMinimap}
                  onChange={(e) =>
                    onChange({ ...settings, showMinimap: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <div className="sm:col-span-2">
                <div className="flex justify-between text-slate-200 font-semibold mb-1">
                  <span>Screen Shake</span>
                  <span className="font-mono">
                    {Math.round(settings.screenShake * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.screenShake}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      screenShake: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>
          </section>

          {/* Key Remapping */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400">
                Key Remapping (Click to Rebind)
              </h3>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...settings,
                    keyBindings: { ...DEFAULT_SM_SETTINGS.keyBindings },
                  })
                }
                className="flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Keys
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BIND_ITEMS.map(({ key, label }) => {
                const isListening = listening === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setListening(isListening ? null : key)}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs transition ${
                      isListening
                        ? "border-amber-300 bg-amber-400/20 text-amber-100"
                        : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-300/40"
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      {isListening
                        ? "..."
                        : formatSmKey(settings.keyBindings[key])}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onReplayTutorial}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 transition hover:border-cyan-300/40"
          >
            View Controls Tutorial
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-2 text-xs font-black tracking-wider text-slate-950 transition hover:brightness-110"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
}
