"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PetalstormHud } from "@/components/petal-storm/PetalstormHud";
import { PetalstormPause } from "@/components/petal-storm/PetalstormPause";
import { PetalstormResultsModal } from "@/components/petal-storm/PetalstormResultsModal";
import { PetalstormSettingsModal } from "@/components/petal-storm/PetalstormSettings";
import { PetalstormTitle } from "@/components/petal-storm/PetalstormTitle";
import { PetalstormTutorial } from "@/components/petal-storm/PetalstormTutorial";
import { PetalstormAudio } from "@/lib/petal-storm/audio";
import {
  DEFAULT_PETAL_SETTINGS,
  GARDENS,
  hasSeenPetalTutorial,
  loadPetalScores,
  loadPetalSettings,
  loadUnlockedGarden,
  markPetalTutorialSeen,
  savePetalScore,
  savePetalSettings,
  unlockGarden,
} from "@/lib/petal-storm/constants";
import { PetalstormRenderer } from "@/lib/petal-storm/renderer";
import { PetalstormWorld } from "@/lib/petal-storm/simulation";
import type {
  DifficultyId,
  GardenId,
  PetalHighScore,
  PetalHudSnapshot,
  PetalInput,
  PetalSettings,
} from "@/types/petal-storm";

const INITIAL_HUD: PetalHudSnapshot = {
  phase: "title",
  gardenId: 1,
  gardenName: GARDENS[1].name,
  gardenSubtitle: GARDENS[1].subtitle,
  score: 0,
  bestScore: 0,
  pearls: 0,
  grazes: 0,
  combo: 0,
  multiplier: 1,
  lives: 3,
  maxLives: 3,
  slowMeter: 100,
  slowTimeActive: false,
  resonance: 45,
  activeLance: 0,
  activeDrones: 0,
  shieldPetals: 0,
  stageTime: 0,
  stageProgress: 0,
  guardian: null,
  banner: null,
  runStats: null,
};

export default function PetalstormGame() {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<PetalstormWorld | null>(null);
  const rendererRef = useRef<PetalstormRenderer | null>(null);
  const audioRef = useRef<PetalstormAudio | null>(null);

  const [settings, setSettings] = useState<PetalSettings>(
    DEFAULT_PETAL_SETTINGS,
  );
  const settingsRef = useRef<PetalSettings>(DEFAULT_PETAL_SETTINGS);
  const [selectedGarden, setSelectedGarden] = useState<GardenId>(1);
  const [unlockedGarden, setUnlockedGarden] = useState<GardenId>(1);
  const [highScores, setHighScores] = useState<PetalHighScore[]>([]);
  const [hud, setHud] = useState<PetalHudSnapshot>(INITIAL_HUD);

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
    leftDown: boolean;
    rightDown: boolean;
    lastMovedAt: number;
  }>({ x: 0, y: 0, leftDown: false, rightDown: false, lastMovedAt: 0 });
  const touchStickRef = useRef<{ active: boolean; mx: number; my: number }>({
    active: false,
    mx: 0,
    my: 0,
  });
  const touchSlowRef = useRef(false);
  const touchFireRef = useRef(false);
  const touchPowerQueuedRef = useRef(false);
  const prevGamepadStartRef = useRef(false);
  const recordedStampRef = useRef<number | null>(null);

  const syncSettings = useCallback((next: PetalSettings) => {
    setSettings(next);
    settingsRef.current = next;
    savePetalSettings(next);
    worldRef.current?.updateSettings(next);
    audioRef.current?.updateSettings(next);
  }, []);

  const launchStage = useCallback(
    (
      gardenId: GardenId,
      opts?: { carryScore?: number; carryLives?: number; carryPearls?: number },
    ) => {
      const world = worldRef.current;
      if (!world) return;
      audioRef.current?.unlock();
      audioRef.current?.playUiClick();
      recordedStampRef.current = null;
      world.startStage(gardenId, settingsRef.current, {
        campaign: true,
        ...opts,
      });
      setShowSettings(false);
      setShowTutorial(false);
      setHud(world.getHudSnapshot());
    },
    [],
  );

  const handleLaunchRequest = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playUiClick();
    if (!hasSeenPetalTutorial()) {
      setTutorialFirstPlay(true);
      setShowTutorial(true);
      return;
    }
    launchStage(selectedGarden);
  }, [launchStage, selectedGarden]);

  const handleDismissTutorial = useCallback(() => {
    audioRef.current?.playUiClick();
    markPetalTutorialSeen();
    setShowTutorial(false);
    if (tutorialFirstPlay) {
      setTutorialFirstPlay(false);
      launchStage(selectedGarden);
    }
  }, [tutorialFirstPlay, launchStage, selectedGarden]);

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
    world.initTitleDemo(selectedGarden);
    setHud(world.getHudSnapshot());
  }, [selectedGarden]);

  const handleNextGarden = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.gardenId >= 3) return;
    const nextId = (world.gardenId + 1) as GardenId;
    setSelectedGarden(nextId);
    launchStage(nextId, {
      carryScore: world.score,
      carryLives: world.lives,
      carryPearls: world.pearlCount,
    });
  }, [launchStage]);

  useEffect(() => {
    const loadedSettings = loadPetalSettings();
    const loadedScores = loadPetalScores();
    const loadedUnlocked = loadUnlockedGarden();
    setSettings(loadedSettings);
    settingsRef.current = loadedSettings;
    setHighScores(loadedScores);
    setUnlockedGarden(loadedUnlocked);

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

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    const initSettings = loadPetalSettings();
    const initScores = loadPetalScores();
    const bestScore = initScores[0]?.score ?? 0;

    const world = new PetalstormWorld(initSettings, bestScore);
    const audio = new PetalstormAudio();
    audio.updateSettings(initSettings);
    const renderer = new PetalstormRenderer(host);

    worldRef.current = world;
    audioRef.current = audio;
    rendererRef.current = renderer;

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;
    let hudSyncAccum = 0;
    const FIXED_DT = 1 / 60;

    const readInput = (): PetalInput => {
      const s = settingsRef.current;
      const keys = keysRef.current;
      const kb = s.keyBindings;

      let moveX = 0;
      let moveY = 0;

      if (touchStickRef.current.active) {
        moveX = touchStickRef.current.mx;
        moveY = touchStickRef.current.my;
      } else {
        const up = keys.has(kb.up) || keys.has("ArrowUp");
        const down = keys.has(kb.down) || keys.has("ArrowDown");
        const left = keys.has(kb.left) || keys.has("ArrowLeft");
        const right = keys.has(kb.right) || keys.has("ArrowRight");
        moveX = (right ? 1 : 0) - (left ? 1 : 0);
        moveY = (down ? 1 : 0) - (up ? 1 : 0);

        if (
          moveX === 0 &&
          moveY === 0 &&
          s.mouseFollow &&
          mouseRef.current.leftDown
        ) {
          const wp = renderer.screenToWorld(
            mouseRef.current.x,
            mouseRef.current.y,
          );
          const dx = wp.x - world.player.x;
          const dy = wp.y - world.player.y;
          const d = Math.hypot(dx, dy);
          if (d > 6) {
            moveX = dx / d;
            moveY = dy / d;
          }
        }
      }

      let gpFire = false;
      let gpSlow = false;
      let gpPower = false;

      if (typeof navigator !== "undefined" && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad) continue;
          const startPressed = Boolean(pad.buttons[9]?.pressed);
          if (startPressed && !prevGamepadStartRef.current) {
            handlePauseToggle();
          }
          prevGamepadStartRef.current = startPressed;

          const lx = pad.axes[0] ?? 0;
          const ly = pad.axes[1] ?? 0;
          const dpadX =
            (pad.buttons[15]?.pressed ? 1 : 0) -
            (pad.buttons[14]?.pressed ? 1 : 0);
          const dpadY =
            (pad.buttons[13]?.pressed ? 1 : 0) -
            (pad.buttons[12]?.pressed ? 1 : 0);
          if (Math.hypot(lx, ly) > 0.18) {
            moveX = lx;
            moveY = ly;
          } else if (dpadX !== 0 || dpadY !== 0) {
            moveX = dpadX;
            moveY = dpadY;
          }
          gpFire = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
          gpSlow = Boolean(pad.buttons[4]?.pressed || pad.buttons[6]?.pressed);
          gpPower = Boolean(
            pad.buttons[1]?.pressed ||
              pad.buttons[2]?.pressed ||
              pad.buttons[3]?.pressed,
          );
          break;
        }
      }

      const touchPow = touchPowerQueuedRef.current;
      touchPowerQueuedRef.current = false;

      return {
        moveX,
        moveY,
        fire:
          keys.has(kb.fire) ||
          mouseRef.current.leftDown ||
          touchFireRef.current ||
          gpFire,
        slowTime:
          keys.has(kb.slowTime) ||
          keys.has("ShiftRight") ||
          mouseRef.current.rightDown ||
          touchSlowRef.current ||
          gpSlow,
        activatePower:
          keys.has(kb.powerUp) || keys.has("KeyE") || touchPow || gpPower,
      };
    };

    const dispatchEvents = () => {
      if (world.pendingEvents.length === 0) return;
      for (const ev of world.pendingEvents) {
        switch (ev.type) {
          case "shoot":
            audio.playShoot(ev.isLance);
            break;
          case "pearl":
            audio.playPearl();
            break;
          case "graze":
            audio.playGraze();
            break;
          case "slowEnter":
            audio.playSlowEnter();
            break;
          case "powerup":
            audio.playPowerup(ev.kind);
            break;
          case "burst":
            audio.playBurst();
            break;
          case "enemyPop":
            audio.playEnemyPop();
            break;
          case "hazardWarn":
            audio.playHazardWarn();
            break;
          case "hazardFire":
            audio.playHazardFire();
            break;
          case "guardianArrive":
            audio.playGuardianArrive();
            break;
          case "guardianPhase":
            audio.playGuardianPhase();
            break;
          case "guardianDefeat":
            audio.playGuardianDefeat();
            break;
          case "shieldAbsorb":
            audio.playShieldAbsorb();
            break;
          case "hit":
            audio.playHit();
            break;
          case "stageClear":
          case "victory":
            audio.playVictory();
            break;
          case "gameover":
            audio.playGameOver();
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

        const modalOpen = isModalOpenRef.current;
        if (world.phase === "playing" && !modalOpen) {
          accum += elapsed;
          const input = readInput();
          while (accum >= FIXED_DT) {
            world.step(FIXED_DT, input);
            accum -= FIXED_DT;
          }
        } else if (world.phase === "title") {
          accum += elapsed;
          while (accum >= FIXED_DT) {
            world.step(FIXED_DT, {
              moveX: 0,
              moveY: 0,
              fire: false,
              slowTime: false,
              activatePower: false,
            });
            accum -= FIXED_DT;
          }
        }

        dispatchEvents();

        audio.setState({
          playing: world.phase === "playing",
          gardenId: world.gardenId,
          slowTime: world.player.slowTimeActive,
          guardianActive: Boolean(world.guardian),
        });

        if (
          (world.phase === "stageClear" ||
            world.phase === "victory" ||
            world.phase === "gameover") &&
          world.runStats &&
          recordedStampRef.current !== world.runStats.timestamp
        ) {
          recordedStampRef.current = world.runStats.timestamp;
          if (world.phase === "stageClear" && world.gardenId < 3) {
            const nextUnlocked = unlockGarden((world.gardenId + 1) as GardenId);
            setUnlockedGarden(nextUnlocked);
          }
          const updated = savePetalScore({
            id: `${world.runStats.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
            score: world.runStats.score,
            gardenId: world.runStats.gardenId,
            difficulty: settingsRef.current.difficulty,
            pearls: world.runStats.pearls,
            rank: world.runStats.rank,
            outcome: world.runStats.outcome,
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSettings) return;
      const world = worldRef.current;
      if (!world) return;

      keysRef.current.add(e.code);
      if (e.code === "Space" && world.phase === "playing") {
        e.preventDefault();
      }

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
        world.phase === "stageClear" &&
        e.code === "Enter" &&
        world.gardenId < 3
      ) {
        e.preventDefault();
        handleNextGarden();
        return;
      }

      if (
        (world.phase === "gameover" ||
          world.phase === "victory" ||
          world.phase === "stageClear") &&
        e.code === "KeyR"
      ) {
        e.preventDefault();
        launchStage(world.gardenId);
        return;
      }

      if (world.phase === "title" && !showTutorial && e.code === "Enter") {
        e.preventDefault();
        handleLaunchRequest();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      mouseRef.current.leftDown = false;
      mouseRef.current.rightDown = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [
    showSettings,
    showTutorial,
    handleDismissTutorial,
    handlePauseToggle,
    handleNextGarden,
    launchStage,
    handleLaunchRequest,
  ]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden select-none bg-void-petal text-foreground">
      <div
        ref={hostRef}
        role="application"
        aria-label="Petalstorm Cosmic Garden Bullet-Hell"
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return;
          const rect = e.currentTarget.getBoundingClientRect();
          mouseRef.current.x = e.clientX - rect.left;
          mouseRef.current.y = e.clientY - rect.top;
          mouseRef.current.lastMovedAt = performance.now();
        }}
        onPointerDown={(e) => {
          audioRef.current?.unlock();
          if (e.pointerType === "touch") return;
          const rect = e.currentTarget.getBoundingClientRect();
          mouseRef.current.x = e.clientX - rect.left;
          mouseRef.current.y = e.clientY - rect.top;
          if (e.button === 2) mouseRef.current.rightDown = true;
          else mouseRef.current.leftDown = true;
        }}
        onPointerUp={(e) => {
          if (e.button === 2) mouseRef.current.rightDown = false;
          else mouseRef.current.leftDown = false;
        }}
        onPointerLeave={() => {
          mouseRef.current.leftDown = false;
          mouseRef.current.rightDown = false;
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 touch-none cursor-crosshair"
      />

      {isPortraitPhone && (
        <div className="pointer-events-none fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-300/40 bg-slate-950/85 px-3.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md">
          Rotate to landscape for best Petalstorm view
        </div>
      )}

      {hud.phase === "title" && !showSettings && !showTutorial && (
        <PetalstormTitle
          settings={settings}
          selectedGarden={selectedGarden}
          unlockedGarden={unlockedGarden}
          highScores={highScores}
          onSelectGarden={(id) => {
            audioRef.current?.playUiClick();
            setSelectedGarden(id);
            worldRef.current?.initTitleDemo(id);
            if (worldRef.current) setHud(worldRef.current.getHudSnapshot());
          }}
          onSelectDifficulty={(difficulty: DifficultyId) => {
            audioRef.current?.playUiClick();
            syncSettings({ ...settingsRef.current, difficulty });
          }}
          onLaunch={handleLaunchRequest}
          onOpenTutorial={() => {
            audioRef.current?.playUiClick();
            setTutorialFirstPlay(false);
            setShowTutorial(true);
          }}
          onOpenSettings={() => {
            audioRef.current?.playUiClick();
            setShowSettings(true);
          }}
          onToggleMute={() => {
            audioRef.current?.unlock();
            syncSettings({
              ...settingsRef.current,
              muted: !settingsRef.current.muted,
            });
          }}
        />
      )}

      {hud.phase === "playing" && (
        <PetalstormHud
          hud={hud}
          settings={settings}
          isTouchDevice={isTouchDevice}
          onPause={handlePauseToggle}
          onToggleMute={() => {
            audioRef.current?.unlock();
            syncSettings({
              ...settingsRef.current,
              muted: !settingsRef.current.muted,
            });
          }}
          onToggleAutoFire={() => {
            audioRef.current?.playUiClick();
            syncSettings({
              ...settingsRef.current,
              autoFire: !settingsRef.current.autoFire,
            });
          }}
          onTouchStick={(active, mx, my) => {
            touchStickRef.current.active = active;
            touchStickRef.current.mx = mx;
            touchStickRef.current.my = my;
          }}
          onTouchSlow={(active) => {
            audioRef.current?.unlock();
            touchSlowRef.current = active;
          }}
          onTouchFire={(active) => {
            audioRef.current?.unlock();
            touchFireRef.current = active;
          }}
          onTouchPower={() => {
            audioRef.current?.unlock();
            touchPowerQueuedRef.current = true;
          }}
        />
      )}

      {hud.phase === "paused" && !showSettings && !showTutorial && (
        <PetalstormPause
          hud={hud}
          onResume={handlePauseToggle}
          onRetry={() => launchStage(hud.gardenId)}
          onOpenSettings={() => {
            audioRef.current?.playUiClick();
            setShowSettings(true);
          }}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {(hud.phase === "stageClear" ||
        hud.phase === "victory" ||
        hud.phase === "gameover") &&
        hud.runStats &&
        !showSettings &&
        !showTutorial && (
          <PetalstormResultsModal
            stats={hud.runStats}
            highScores={highScores}
            hasNextGarden={hud.gardenId < 3}
            onNextGarden={handleNextGarden}
            onRetryStage={() => launchStage(hud.gardenId)}
            onStageMap={handleQuitToTitle}
          />
        )}

      {showTutorial && (
        <PetalstormTutorial
          settings={settings}
          isFirstPlay={tutorialFirstPlay}
          onDismiss={handleDismissTutorial}
        />
      )}

      {showSettings && (
        <PetalstormSettingsModal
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
