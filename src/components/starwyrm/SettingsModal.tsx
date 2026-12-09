"use client";

import { RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, formatKeyLabel } from "@/lib/starwyrm/constants";
import type { GameSettings, KeyBindings } from "@/types/starwyrm";

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  onReplayTutorial: () => void;
}

const BIND_LABELS: Array<{ key: keyof KeyBindings; label: string }> = [
  { key: "up", label: "Steer Up" },
  { key: "down", label: "Steer Down" },
  { key: "left", label: "Steer / Turn Left" },
  { key: "right", label: "Steer / Turn Right" },
  { key: "boost", label: "Boost" },
  { key: "pause", label: "Pause" },
];

export function SettingsModal({
  settings,
  onChange,
  onClose,
  onReplayTutorial,
}: SettingsModalProps) {
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(
    null,
  );

  useEffect(() => {
    if (!listeningKey) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape" && listeningKey !== "pause") {
        setListeningKey(null);
        return;
      }
      onChange({
        ...settings,
        keyBindings: {
          ...settings.keyBindings,
          [listeningKey]: e.code,
        },
      });
      setListeningKey(null);
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [listeningKey, settings, onChange]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-md">
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-3xl border border-cyan-300/30 bg-slate-950/95 shadow-[0_0_60px_rgba(34,211,238,0.2)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              Preferences & Accessibility
            </div>
            <h2 className="text-xl font-black text-white">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 transition hover:border-cyan-300/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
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
              Steering & Input
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">
                  Keyboard Steering
                </span>
                <select
                  value={settings.keyboardMode}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      keyboardMode: e.target
                        .value as GameSettings["keyboardMode"],
                    })
                  }
                  className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  <option value="directional">Directional (WASD/Arrows)</option>
                  <option value="rotational">Rotational (Left/Right)</option>
                </select>
              </div>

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
                        .value as GameSettings["showTouchControls"],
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
                  Mouse Cursor Steering
                </span>
                <input
                  type="checkbox"
                  checked={settings.mouseSteer}
                  onChange={(e) =>
                    onChange({ ...settings, mouseSteer: e.target.checked })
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
                    keyBindings: { ...DEFAULT_SETTINGS.keyBindings },
                  })
                }
                className="flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Keys
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BIND_LABELS.map(({ key, label }) => {
                const isListening = listeningKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setListeningKey(isListening ? null : key)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                      isListening
                        ? "border-amber-300 bg-amber-400/20 text-amber-100"
                        : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-300/40"
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span className="ml-2 rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                      {isListening
                        ? "Press..."
                        : formatKeyLabel(settings.keyBindings[key])}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visuals & Accessibility */}
          <section className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400">
              Visuals & Accessibility
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
              <div>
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

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-semibold text-slate-200">
                  High-Contrast Hazards
                </span>
                <input
                  type="checkbox"
                  checked={settings.highContrastHazards}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      highContrastHazards: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Footer */}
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
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-6 py-2 text-xs font-black tracking-wider text-slate-950 transition hover:brightness-110"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
}
