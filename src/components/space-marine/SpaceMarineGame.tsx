"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SpaceMarineHud } from "@/components/space-marine/SpaceMarineHud";
import { SpaceMarinePause } from "@/components/space-marine/SpaceMarinePause";
import { SpaceMarineResultsModal } from "@/components/space-marine/SpaceMarineResultsModal";
import { SpaceMarineSettingsModal } from "@/components/space-marine/SpaceMarineSettings";
import { SpaceMarineTitle } from "@/components/space-marine/SpaceMarineTitle";
import { SpaceMarineTutorial } from "@/components/space-marine/SpaceMarineTutorial";
import { SpaceMarineUpgradeModal } from "@/components/space-marine/SpaceMarineUpgradeModal";
import { SpaceMarineAudio } from "@/lib/space-marine/audio";
import {
  DEFAULT_SM_SETTINGS,
  hasSeenSmTutorial,
  loadSmHighScores,
  loadSmSettings,
  markSmTutorialSeen,
  SM_H,
  SM_MAX_WAVES,
  SM_W,
  saveSmHighScore,
  saveSmSettings,
} from "@/lib/space-marine/constants";
import { SpaceMarineRenderer } from "@/lib/space-marine/renderer";
import { SpaceMarineWorld } from "@/lib/space-marine/simulation";
import type {
  ShipSkinId,
  SpaceMarineHighScore,
  SpaceMarineHudSnapshot,
  SpaceMarineInput,
  SpaceMarineSettings,
} from "@/types/space-marine";

const INITIAL_HUD: SpaceMarineHudSnapshot = {
  phase: "title",
  score: 0,
  bestScore: 0,
  wave: 1,
  maxWaves: SM_MAX_WAVES,
  lives: 3,
  maxLives: 5,
  multiplier: 1,
  combo: 0,
  comboTimer: 0,
  ammo: 12,
  maxAmmo: 12,
  bombs: 1,
  boostCooldown: 0,
  bossHp: 100,
  bossMaxHp: 100,
  showBoss: false,
  activePU: {},
  upgrades: { speed: 0, fireRate: 0, triShot: 0, shield: 0, bomb: 0 },
  announceText: "",
  announceOpacity: 0,
  minimapEntities: {
    asteroids: [],
    enemies: [],
    boss: null,
    powerups: [],
    player: { x: SM_W / 2, y: SM_H / 2, rot: 0 },
  },
  runSummary: null,
};

export default function SpaceMarineGame() {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<SpaceMarineWorld | null>(null);
  const rendererRef = useRef<SpaceMarineRenderer | null>(null);
  const audioRef = useRef<SpaceMarineAudio | null>(null);

  const [settings, setSettings] =
    useState<SpaceMarineSettings>(DEFAULT_SM_SETTINGS);
  const settingsRef = useRef<SpaceMarineSettings>(DEFAULT_SM_SETTINGS);
  const [highScores, setHighScores] = useState<SpaceMarineHighScore[]>([]);
  const [hud, setHud] = useState<SpaceMarineHudSnapshot>(INITIAL_HUD);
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
    down: boolean;
    lastMovedAt: number;
  }>({
    x: SM_W / 2,
    y: SM_H / 2,
    down: false,
    lastMovedAt: 0,
  });
  const lastKbTurnAtRef = useRef(0);
  const touchStickRef = useRef<{ active: boolean; vx: number; vy: number }>({
    active: false,
    vx: 0,
    vy: 0,
  });
  const touchFireRef = useRef(false);
  const touchBoostRef = useRef(false);
  const touchBombQueuedRef = useRef(false);
  const prevGamepadStartRef = useRef(false);
  const recordedRunRef = useRef<number | null>(null);

  const syncSettings = useCallback((next: SpaceMarineSettings) => {
    setSettings(next);
    settingsRef.current = next;
    saveSmSettings(next);
    worldRef.current?.updateSettings(next);
    audioRef.current?.updateSettings(next);
  }, []);

  const launchActualMission = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    audioRef.current?.unlock();
    audioRef.current?.playUiClick();
    recordedRunRef.current = null;
    world.startMission(settingsRef.current);
    setShowSettings(false);
    setShowTutorial(false);
    setHud(world.getHudSnapshot());
  }, []);

  const handleStartRequest = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playUiClick();
    if (!hasSeenSmTutorial()) {
      setTutorialFirstPlay(true);
      setShowTutorial(true);
      return;
    }
    launchActualMission();
  }, [launchActualMission]);

  const handleDismissTutorial = useCallback(() => {
    audioRef.current?.playUiClick();
    markSmTutorialSeen();
    setShowTutorial(false);
    if (tutorialFirstPlay) {
      setTutorialFirstPlay(false);
      launchActualMission();
    }
  }, [tutorialFirstPlay, launchActualMission]);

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
    (skinId: ShipSkinId) => {
      audioRef.current?.playUiClick();
      syncSettings({ ...settingsRef.current, skinId });
    },
    [syncSettings],
  );

  const handleBuyUpgrade = useCallback((key: string) => {
    const world = worldRef.current;
    if (!world) return;
    if (world.buyUpgrade(key)) {
      audioRef.current?.playUpgrade();
      setHud(world.getHudSnapshot());
    }
  }, []);

  const handleNextWave = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    audioRef.current?.playUiClick();
    world.startNextWave();
    setHud(world.getHudSnapshot());
  }, []);

  useEffect(() => {
    const loadedSettings = loadSmSettings();
    const loadedScores = loadSmHighScores();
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

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    const initialSettings = loadSmSettings();
    const initialScores = loadSmHighScores();
    const bestScore = initialScores[0]?.score ?? 0;

    const world = new SpaceMarineWorld(initialSettings, bestScore);
    const audio = new SpaceMarineAudio();
    audio.updateSettings(initialSettings);
    const renderer = new SpaceMarineRenderer(host);

    worldRef.current = world;
    audioRef.current = audio;
    rendererRef.current = renderer;

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;
    let hudSyncAccum = 0;
    const FIXED_DT = 1 / 60;

    const readInput = (): SpaceMarineInput => {
      const s = settingsRef.current;
      const keys = keysRef.current;
      const kb = s.keyBindings;

      const turnLeft = keys.has(kb.turnLeft) || keys.has("ArrowLeft");
      const turnRight = keys.has(kb.turnRight) || keys.has("ArrowRight");
      const thrust = keys.has(kb.thrust) || keys.has("ArrowUp");
      const reverse = keys.has(kb.reverse) || keys.has("ArrowDown");
      const strafeLeft = keys.has("BracketLeft");
      const strafeRight = keys.has("BracketRight");
      const kbFire = keys.has(kb.fire);
      const kbBoost =
        keys.has(kb.boost) || keys.has("ShiftRight") || keys.has("ShiftLeft");
      const kbBomb = keys.has(kb.bomb);

      if (turnLeft || turnRight) {
        lastKbTurnAtRef.current = performance.now();
      }

      // Gamepad polling
      let gpMoveX = 0;
      let gpMoveY = 0;
      let gpAimAngle: number | null = null;
      let gpFire = false;
      let gpBoost = false;
      let gpBomb = false;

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
          if (Math.hypot(lx, ly) > 0.2) {
            gpMoveX = lx;
            gpMoveY = ly;
          }
          const rx = pad.axes[2] ?? 0;
          const ry = pad.axes[3] ?? 0;
          if (Math.hypot(rx, ry) > 0.25) {
            gpAimAngle = Math.atan2(rx, -ry);
          }
          gpFire = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
          gpBoost = Boolean(pad.buttons[1]?.pressed || pad.buttons[6]?.pressed);
          gpBomb = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed);
          break;
        }
      }

      let aimAngle: number | null = gpAimAngle;
      if (
        aimAngle === null &&
        s.mouseAim &&
        mouseRef.current.lastMovedAt > lastKbTurnAtRef.current &&
        !touchStickRef.current.active
      ) {
        const worldMouse = renderer.screenToWorld(
          mouseRef.current.x,
          mouseRef.current.y,
        );
        aimAngle = Math.atan2(
          worldMouse.x - world.player.x,
          -(worldMouse.y - world.player.y),
        );
      }

      const touchBomb = touchBombQueuedRef.current;
      touchBombQueuedRef.current = false;

      return {
        turnAxis: (turnRight ? 1 : 0) - (turnLeft ? 1 : 0),
        thrust,
        reverse,
        strafeAxis: (strafeRight ? 1 : 0) - (strafeLeft ? 1 : 0),
        moveVectorActive:
          touchStickRef.current.active || gpMoveX !== 0 || gpMoveY !== 0,
        moveVectorX: touchStickRef.current.active
          ? touchStickRef.current.vx
          : gpMoveX,
        moveVectorY: touchStickRef.current.active
          ? touchStickRef.current.vy
          : gpMoveY,
        aimAngle,
        fire: kbFire || mouseRef.current.down || touchFireRef.current || gpFire,
        boost: kbBoost || touchBoostRef.current || gpBoost,
        smartBomb: kbBomb || touchBomb || gpBomb,
      };
    };

    const dispatchEvents = () => {
      if (world.pendingEvents.length === 0) return;
      for (const ev of world.pendingEvents) {
        switch (ev.type) {
          case "laser":
            audio.playLaser(false);
            break;
          case "triShot":
            audio.playLaser(true);
            break;
          case "boost":
            audio.playBoost();
            break;
          case "asteroidBreak":
            audio.playAsteroidBreak(ev.size);
            break;
          case "enemyBoom":
            audio.playEnemyBoom(ev.isGunship);
            break;
          case "bossBoom":
            audio.playBossBoom();
            break;
          case "smartBomb":
            audio.playSmartBomb();
            break;
          case "powerup":
            audio.playPowerup();
            break;
          case "shieldAbsorb":
            audio.playShieldAbsorb();
            break;
          case "graze":
            audio.playGraze();
            break;
          case "hit":
            audio.playHit();
            break;
          case "waveClear":
            audio.playWaveClear();
            break;
          case "bossAppear":
            audio.playBossAppear();
            break;
          case "upgrade":
            audio.playUpgrade();
            break;
          case "win":
            audio.playWin();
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
            world.step(input);
            accum -= FIXED_DT;
          }
        } else if (world.phase === "title") {
          accum += elapsed;
          while (accum >= FIXED_DT) {
            world.step({
              turnAxis: 0,
              thrust: false,
              reverse: false,
              strafeAxis: 0,
              moveVectorActive: false,
              moveVectorX: 0,
              moveVectorY: 0,
              aimAngle: null,
              fire: false,
              boost: false,
              smartBomb: false,
            });
            accum -= FIXED_DT;
          }
        }

        dispatchEvents();

        audio.setState({
          playing: world.phase === "playing",
          wave: world.wave,
          bossActive: Boolean(world.boss),
          timeSlow: world.activePU.slow > 0,
        });

        // Save high score and sync HUD when phase transitions out of playing
        if (
          (world.phase === "gameover" || world.phase === "win") &&
          world.runSummary &&
          recordedRunRef.current !== world.runSummary.timestamp
        ) {
          recordedRunRef.current = world.runSummary.timestamp;
          const updated = saveSmHighScore({
            id: `${world.runSummary.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
            score: world.runSummary.score,
            wave: world.runSummary.wave,
            outcome: world.runSummary.outcome,
            enemiesDestroyed: world.runSummary.enemiesDestroyed,
            peakCombo: world.runSummary.peakCombo,
            skinId: settingsRef.current.skinId,
            dateIso: new Date().toISOString(),
          });
          setHighScores(updated);
          setHud(world.getHudSnapshot());
        } else if (world.phase === "upgrade") {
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

      if (world.phase === "upgrade" && e.code === "Enter") {
        e.preventDefault();
        handleNextWave();
        return;
      }

      if (
        (world.phase === "gameover" || world.phase === "win") &&
        (e.code === "KeyR" || e.code === "Enter")
      ) {
        e.preventDefault();
        launchActualMission();
        return;
      }

      if (world.phase === "title" && !showTutorial && e.code === "Enter") {
        e.preventDefault();
        handleStartRequest();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      mouseRef.current.down = false;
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
    handleNextWave,
    launchActualMission,
    handleStartRequest,
  ]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden select-none bg-void-marine text-foreground">
      <div
        ref={hostRef}
        role="application"
        aria-label="Space Marine Void Shooter"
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
          if (worldRef.current?.phase === "playing") {
            mouseRef.current.down = true;
          }
        }}
        onPointerUp={() => {
          mouseRef.current.down = false;
        }}
        onPointerLeave={() => {
          mouseRef.current.down = false;
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 touch-none cursor-crosshair"
      />

      {isPortraitPhone && (
        <div className="pointer-events-none fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-300/40 bg-slate-950/85 px-3.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md">
          Rotate to landscape for best Space Marine view
        </div>
      )}

      {hud.phase === "title" && !showSettings && !showTutorial && (
        <SpaceMarineTitle
          settings={settings}
          highScores={highScores}
          onStartMission={handleStartRequest}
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

      {hud.phase === "playing" && (
        <SpaceMarineHud
          hud={hud}
          settings={settings}
          isTouchDevice={isTouchDevice}
          onPause={handlePauseToggle}
          onToggleMute={handleToggleMute}
          onTouchStick={(active, vx, vy) => {
            touchStickRef.current.active = active;
            touchStickRef.current.vx = vx;
            touchStickRef.current.vy = vy;
          }}
          onTouchFire={(active) => {
            audioRef.current?.unlock();
            touchFireRef.current = active;
          }}
          onTouchBoost={(active) => {
            audioRef.current?.unlock();
            touchBoostRef.current = active;
          }}
          onTouchBomb={() => {
            audioRef.current?.unlock();
            touchBombQueuedRef.current = true;
          }}
        />
      )}

      {hud.phase === "paused" && !showSettings && !showTutorial && (
        <SpaceMarinePause
          hud={hud}
          onResume={handlePauseToggle}
          onRestart={launchActualMission}
          onOpenSettings={() => {
            audioRef.current?.playUiClick();
            setShowSettings(true);
          }}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {hud.phase === "upgrade" && !showSettings && !showTutorial && (
        <SpaceMarineUpgradeModal
          hud={hud}
          onBuyUpgrade={handleBuyUpgrade}
          onNextWave={handleNextWave}
        />
      )}

      {(hud.phase === "gameover" || hud.phase === "win") &&
        hud.runSummary &&
        !showSettings &&
        !showTutorial && (
          <SpaceMarineResultsModal
            summary={hud.runSummary}
            highScores={highScores}
            onRestart={launchActualMission}
            onQuitToTitle={handleQuitToTitle}
          />
        )}

      {showTutorial && (
        <SpaceMarineTutorial
          settings={settings}
          isFirstPlay={tutorialFirstPlay}
          onDismiss={handleDismissTutorial}
        />
      )}

      {showSettings && (
        <SpaceMarineSettingsModal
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
