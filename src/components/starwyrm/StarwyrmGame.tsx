"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameHud } from "@/components/starwyrm/GameHud";
import { PauseModal } from "@/components/starwyrm/PauseModal";
import { ResultsModal } from "@/components/starwyrm/ResultsModal";
import { SettingsModal } from "@/components/starwyrm/SettingsModal";
import { TitleOverlay } from "@/components/starwyrm/TitleOverlay";
import { TutorialModal } from "@/components/starwyrm/TutorialModal";
import { StarwyrmAudio } from "@/lib/starwyrm/audio";
import {
  DEFAULT_SETTINGS,
  hasSeenTutorial,
  loadHighScores,
  loadSettings,
  markTutorialSeen,
  saveHighScore,
  saveSettings,
} from "@/lib/starwyrm/constants";
import { StarwyrmRenderer } from "@/lib/starwyrm/renderer";
import { StarwyrmWorld } from "@/lib/starwyrm/simulation";
import type {
  ControlInput,
  GameSettings,
  HighScoreRecord,
  HudSnapshot,
  SkinId,
} from "@/types/starwyrm";

const INITIAL_HUD: HudSnapshot = {
  phase: "title",
  score: 0,
  bestScore: 0,
  length: 14,
  bestLength: 14,
  mass: 112,
  boostEnergy: 100,
  maxBoost: 100,
  boosting: false,
  hasCrown: false,
  crownOwnerName: null,
  crownEventActive: false,
  crownEventTimer: 0,
  crownTime: 0,
  bountyCaptures: 0,
  hazardsSurvived: 0,
  intensity: 1,
  intensityProgress: 0,
  boundaryWarning: false,
  spawnShield: 0,
  playerRank: 1,
  totalContenders: 7,
  leaderboard: [],
  activeBanner: null,
  minimapBlips: [],
  playerAngle: 0,
  arenaRadius: 2250,
  runSummary: null,
};

export default function StarwyrmGame() {
  const stageHostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<StarwyrmWorld | null>(null);
  const rendererRef = useRef<StarwyrmRenderer | null>(null);
  const audioRef = useRef<StarwyrmAudio | null>(null);

  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const settingsRef = useRef<GameSettings>(DEFAULT_SETTINGS);
  const [highScores, setHighScores] = useState<HighScoreRecord[]>([]);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = showSettings || showTutorial;
  const [tutorialFirstPlay, setTutorialFirstPlay] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitPhone, setIsPortraitPhone] = useState(false);

  const keysRef = useRef<Set<string>>(new Set());
  const mouseRef = useRef<{
    x: number;
    y: number;
    active: boolean;
    down: boolean;
    lastMovedAt: number;
  }>({ x: 0, y: 0, active: false, down: false, lastMovedAt: 0 });
  const lastKeyboardSteerAtRef = useRef(0);
  const touchStickRef = useRef<{ active: boolean; angle: number }>({
    active: false,
    angle: 0,
  });
  const touchBoostRef = useRef(false);
  const prevGamepadStartRef = useRef(false);
  const recordedRunTimestampRef = useRef<number | null>(null);

  const syncSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    settingsRef.current = next;
    saveSettings(next);
    worldRef.current?.updateSettings(next);
    audioRef.current?.updateSettings(next);
  }, []);

  const launchActualRun = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    audioRef.current?.unlock();
    audioRef.current?.playUiClick();
    recordedRunTimestampRef.current = null;
    world.startRun(settingsRef.current);
    setShowSettings(false);
    setShowTutorial(false);
    setHud(world.getHudSnapshot());
  }, []);

  const handleStartRequest = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playUiClick();
    if (!hasSeenTutorial()) {
      setTutorialFirstPlay(true);
      setShowTutorial(true);
      return;
    }
    launchActualRun();
  }, [launchActualRun]);

  const handleDismissTutorial = useCallback(() => {
    audioRef.current?.playUiClick();
    markTutorialSeen();
    setShowTutorial(false);
    if (tutorialFirstPlay) {
      setTutorialFirstPlay(false);
      launchActualRun();
    }
  }, [tutorialFirstPlay, launchActualRun]);

  const handlePauseToggle = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    if (world.phase === "playing") {
      world.phase = "paused";
      audioRef.current?.playUiClick();
      setHud(world.getHudSnapshot());
    } else if (world.phase === "paused") {
      world.phase = "playing";
      setShowSettings(false);
      setShowTutorial(false);
      audioRef.current?.playUiClick();
      setHud(world.getHudSnapshot());
    }
  }, []);

  const handleQuitToTitle = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    audioRef.current?.playUiClick();
    setShowSettings(false);
    setShowTutorial(false);
    world.initTitleDemo();
    setHud(world.getHudSnapshot());
  }, []);

  const handleToggleMute = useCallback(() => {
    audioRef.current?.unlock();
    syncSettings({ ...settingsRef.current, muted: !settingsRef.current.muted });
  }, [syncSettings]);

  const handleSelectSkin = useCallback(
    (skinId: SkinId) => {
      audioRef.current?.playUiClick();
      syncSettings({ ...settingsRef.current, skinId });
    },
    [syncSettings],
  );

  // Initialize localStorage state, touch detection & viewport orientation check
  useEffect(() => {
    const loadedSettings = loadSettings();
    const loadedScores = loadHighScores();
    setSettings(loadedSettings);
    settingsRef.current = loadedSettings;
    setHighScores(loadedScores);

    const checkDevice = () => {
      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasTouch);
      setIsPortraitPhone(
        hasTouch &&
          window.innerHeight > window.innerWidth &&
          window.innerWidth < 900,
      );
    };
    checkDevice();
    window.addEventListener("resize", checkDevice);
    return () => window.removeEventListener("resize", checkDevice);
  }, []);

  // Initialize PixiJS renderer, simulation world, audio & loop
  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;

    let cancelled = false;
    const initialSettings = loadSettings();
    const initialScores = loadHighScores();
    const bestScore = initialScores[0]?.score ?? 0;
    const bestLength = initialScores.reduce(
      (mx, r) => Math.max(mx, r.length),
      14,
    );

    const world = new StarwyrmWorld(initialSettings, bestScore, bestLength);
    const audio = new StarwyrmAudio();
    audio.updateSettings(initialSettings);
    const renderer = new StarwyrmRenderer(host);

    worldRef.current = world;
    audioRef.current = audio;
    rendererRef.current = renderer;

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;
    let hudSyncAccum = 0;
    const FIXED_DT = 1 / 60;

    const readControlInput = (): ControlInput => {
      const s = settingsRef.current;
      const keys = keysRef.current;

      // 1. Touch joystick takes priority when active
      if (touchStickRef.current.active) {
        return {
          hasDirectionalInput: true,
          steerAngle: touchStickRef.current.angle,
          turnAxis: 0,
          boosting: touchBoostRef.current,
        };
      }

      // 2. Keyboard input (supports both remapped keys & Arrow equivalents)
      const up = keys.has(s.keyBindings.up) || keys.has("ArrowUp");
      const down = keys.has(s.keyBindings.down) || keys.has("ArrowDown");
      const left = keys.has(s.keyBindings.left) || keys.has("ArrowLeft");
      const right = keys.has(s.keyBindings.right) || keys.has("ArrowRight");
      const kbBoost =
        keys.has(s.keyBindings.boost) ||
        keys.has("ShiftLeft") ||
        keys.has("ShiftRight");

      if (s.keyboardMode === "rotational" && (left || right)) {
        lastKeyboardSteerAtRef.current = performance.now();
        return {
          hasDirectionalInput: false,
          steerAngle: 0,
          turnAxis: (right ? 1 : 0) - (left ? 1 : 0),
          boosting: kbBoost || mouseRef.current.down,
        };
      }

      const kx = (right ? 1 : 0) - (left ? 1 : 0);
      const ky = (down ? 1 : 0) - (up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        lastKeyboardSteerAtRef.current = performance.now();
        return {
          hasDirectionalInput: true,
          steerAngle: Math.atan2(ky, kx),
          turnAxis: 0,
          boosting: kbBoost || mouseRef.current.down,
        };
      }

      // 3. Gamepad polling
      if (typeof navigator !== "undefined" && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad) continue;
          const startPressed = Boolean(pad.buttons[9]?.pressed);
          if (startPressed && !prevGamepadStartRef.current) {
            handlePauseToggle();
          }
          prevGamepadStartRef.current = startPressed;

          const gx = pad.axes[0] ?? 0;
          const gy = pad.axes[1] ?? 0;
          const dpadX =
            (pad.buttons[15]?.pressed ? 1 : 0) -
            (pad.buttons[14]?.pressed ? 1 : 0);
          const dpadY =
            (pad.buttons[13]?.pressed ? 1 : 0) -
            (pad.buttons[12]?.pressed ? 1 : 0);
          const sx = Math.abs(gx) > 0.18 ? gx : dpadX;
          const sy = Math.abs(gy) > 0.18 ? gy : dpadY;

          const gpBoost = Boolean(
            pad.buttons[0]?.pressed ||
              pad.buttons[5]?.pressed ||
              pad.buttons[7]?.pressed,
          );
          if (sx !== 0 || sy !== 0 || gpBoost) {
            return {
              hasDirectionalInput: sx !== 0 || sy !== 0,
              steerAngle: Math.atan2(sy, sx),
              turnAxis: 0,
              boosting: kbBoost || gpBoost || mouseRef.current.down,
            };
          }
          break;
        }
      }

      // 4. Mouse steering (yields if keyboard was used more recently)
      const player = world.getPlayer();
      if (
        s.mouseSteer &&
        mouseRef.current.active &&
        mouseRef.current.lastMovedAt > lastKeyboardSteerAtRef.current &&
        player
      ) {
        const worldPos = renderer.screenToWorld(
          mouseRef.current.x,
          mouseRef.current.y,
          world,
        );
        const dx = worldPos.x - player.x;
        const dy = worldPos.y - player.y;
        if (dx * dx + dy * dy > 100) {
          return {
            hasDirectionalInput: true,
            steerAngle: Math.atan2(dy, dx),
            turnAxis: 0,
            boosting: kbBoost || mouseRef.current.down,
          };
        }
      }

      return {
        hasDirectionalInput: false,
        steerAngle: 0,
        turnAxis: 0,
        boosting: kbBoost || mouseRef.current.down,
      };
    };

    const dispatchAudioEvents = () => {
      if (world.pendingEvents.length === 0) return;
      for (const ev of world.pendingEvents) {
        switch (ev.type) {
          case "eat":
            audio.playEat((ev.intensity ?? 1) > 1);
            break;
          case "comet":
            audio.playComet();
            break;
          case "crunch":
            audio.playCrunch();
            break;
          case "moonChip":
            audio.playMoonChip();
            break;
          case "boostStart":
            audio.playBoostStart();
            break;
          case "sever":
            audio.playSever();
            break;
          case "nearMiss":
            audio.playNearMiss();
            break;
          case "crownSteal":
            audio.playCrownSteal();
            break;
          case "crownEvent":
            audio.playCrownEvent();
            break;
          case "milestone":
            audio.playMilestone();
            break;
          case "flareWarn":
            audio.playFlareWarn();
            break;
          case "flareBlast":
            audio.playFlareBlast();
            break;
          case "mineWarn":
            audio.playMineWarn();
            break;
          case "mineBlast":
            audio.playMineBlast();
            break;
          case "death":
            audio.playDeath();
            break;
        }
      }
      world.pendingEvents.length = 0;
    };

    renderer.init().then(() => {
      if (cancelled) return;
      setHud(world.getHudSnapshot());

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        const isModalOpen = isModalOpenRef.current;
        if (world.phase === "playing" && !isModalOpen) {
          accum += elapsed;
          const input = readControlInput();
          while (accum >= FIXED_DT) {
            world.step(FIXED_DT, input);
            accum -= FIXED_DT;
          }
        } else if (world.phase === "title") {
          accum += elapsed;
          while (accum >= FIXED_DT) {
            world.step(FIXED_DT, {
              hasDirectionalInput: false,
              steerAngle: 0,
              turnAxis: 0,
              boosting: false,
            });
            accum -= FIXED_DT;
          }
        }

        dispatchAudioEvents();

        const player = world.getPlayer();
        audio.setPlayState({
          playing: world.phase === "playing",
          intensity: world.intensity,
          hasCrown: Boolean(player && world.crownOwnerId === player.id),
          boosting: Boolean(player?.boosting),
        });

        // Save high score once when a run ends
        if (
          world.phase === "gameover" &&
          world.runSummary &&
          recordedRunTimestampRef.current !== world.runSummary.timestamp
        ) {
          recordedRunTimestampRef.current = world.runSummary.timestamp;
          const updated = saveHighScore({
            id: `${world.runSummary.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
            score: world.runSummary.score,
            length: world.runSummary.length,
            mass: world.runSummary.mass,
            bountyCaptures: world.runSummary.bountyCaptures,
            crownTime: world.runSummary.crownTime,
            hazardsSurvived: world.runSummary.hazardsSurvived,
            skinId: settingsRef.current.skinId,
            dateIso: new Date().toISOString(),
          });
          setHighScores(updated);
          setHud(world.getHudSnapshot());
        }

        renderer.render(world, settingsRef.current, elapsed);

        hudSyncAccum += elapsed;
        if (hudSyncAccum >= 0.065) {
          hudSyncAccum = 0;
          if (world.phase === "playing") {
            setHud(world.getHudSnapshot());
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      renderer.destroy();
      audio.dispose();
    };
  }, [handlePauseToggle]);

  // Keep pause clean if settings/tutorial opened during play
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings) return;
      const world = worldRef.current;
      if (!world) return;

      keysRef.current.add(e.code);

      if (
        e.code === settingsRef.current.keyBindings.pause ||
        e.code === "KeyP" ||
        e.code === "Escape"
      ) {
        if (showTutorial) {
          handleDismissTutorial();
          return;
        }
        if (world.phase === "playing" || world.phase === "paused") {
          e.preventDefault();
          handlePauseToggle();
          return;
        }
      }

      if (
        world.phase === "gameover" &&
        (e.code === "KeyR" || e.code === "Enter")
      ) {
        e.preventDefault();
        launchActualRun();
        return;
      }

      if (world.phase === "title" && !showTutorial && e.code === "Enter") {
        e.preventDefault();
        handleStartRequest();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const handleBlur = () => {
      keysRef.current.clear();
      mouseRef.current.down = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [
    showSettings,
    showTutorial,
    handleDismissTutorial,
    handlePauseToggle,
    launchActualRun,
    handleStartRequest,
  ]);

  // Pointer listeners on stage host for mouse steering + boost click
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = e.clientX - rect.left;
    mouseRef.current.y = e.clientY - rect.top;
    mouseRef.current.active = true;
    mouseRef.current.lastMovedAt = performance.now();
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    audioRef.current?.unlock();
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = e.clientX - rect.left;
    mouseRef.current.y = e.clientY - rect.top;
    mouseRef.current.active = true;
    if (worldRef.current?.phase === "playing") {
      mouseRef.current.down = true;
    }
  };

  const handleStagePointerUp = () => {
    mouseRef.current.down = false;
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden select-none bg-void-wyrm text-foreground">
      {/* PixiJS Fullscreen Arena Canvas Host */}
      <div
        ref={stageHostRef}
        role="application"
        aria-label="Starwyrm Cosmic Arena"
        onPointerMove={handleStagePointerMove}
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        onPointerLeave={handleStagePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 touch-none cursor-crosshair"
      />

      {/* Landscape Phone Orientation Hint (non-blocking) */}
      {isPortraitPhone && (
        <div className="pointer-events-none fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-300/40 bg-slate-950/85 px-3.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md">
          Rotate to landscape for best Starwyrm view
        </div>
      )}

      {/* Title Screen */}
      {hud.phase === "title" && !showSettings && !showTutorial && (
        <TitleOverlay
          settings={settings}
          highScores={highScores}
          bestLength={hud.bestLength}
          onStartRun={handleStartRequest}
          onOpenTutorial={() => {
            audioRef.current?.playUiClick();
            setTutorialFirstPlay(false);
            setShowTutorial(true);
          }}
          onOpenSettings={() => {
            audioRef.current?.playUiClick();
            setShowSettings(true);
          }}
          onSelectSkin={handleSelectSkin}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Live Playing HUD */}
      {hud.phase === "playing" && (
        <GameHud
          hud={hud}
          settings={settings}
          isTouchDevice={isTouchDevice}
          onPause={handlePauseToggle}
          onToggleMute={handleToggleMute}
          onTouchStick={(active, angle) => {
            touchStickRef.current.active = active;
            touchStickRef.current.angle = angle;
          }}
          onTouchBoost={(active) => {
            audioRef.current?.unlock();
            touchBoostRef.current = active;
          }}
        />
      )}

      {/* Pause Overlay */}
      {hud.phase === "paused" && !showSettings && !showTutorial && (
        <PauseModal
          hud={hud}
          onResume={handlePauseToggle}
          onRestart={launchActualRun}
          onOpenSettings={() => {
            audioRef.current?.playUiClick();
            setShowSettings(true);
          }}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* Results / Game Over Overlay */}
      {hud.phase === "gameover" &&
        hud.runSummary &&
        !showSettings &&
        !showTutorial && (
          <ResultsModal
            summary={hud.runSummary}
            highScores={highScores}
            onRestart={launchActualRun}
            onQuitToTitle={handleQuitToTitle}
          />
        )}

      {/* First-Play / How-To-Play Tutorial Modal */}
      {showTutorial && (
        <TutorialModal
          settings={settings}
          isFirstPlay={tutorialFirstPlay}
          onDismiss={handleDismissTutorial}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={syncSettings}
          onClose={() => {
            audioRef.current?.playUiClick();
            setShowSettings(false);
          }}
          onReplayTutorial={() => {
            audioRef.current?.playUiClick();
            setShowSettings(false);
            setTutorialFirstPlay(false);
            setShowTutorial(true);
          }}
        />
      )}
    </div>
  );
}
