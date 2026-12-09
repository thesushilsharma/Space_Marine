import type { PU_TYPES } from "@/lib/game-constants";

export type SpaceMarinePhase =
  | "title"
  | "playing"
  | "paused"
  | "upgrade"
  | "gameover"
  | "win";

export type ShipSkinId = "vanguard" | "solaris" | "nebula" | "emerald";

export type SpaceMarineKeyboardMode = "arcade" | "twinStick";

export interface SpaceMarineKeyBindings {
  thrust: string;
  reverse: string;
  turnLeft: string;
  turnRight: string;
  fire: string;
  boost: string;
  bomb: string;
  pause: string;
}

export interface SpaceMarineSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  mouseAim: boolean;
  screenShake: number;
  highContrastBullets: boolean;
  showMinimap: boolean;
  showTouchControls: "auto" | "always" | "off";
  skinId: ShipSkinId;
  keyBindings: SpaceMarineKeyBindings;
}

export interface ShipSkinDef {
  id: ShipSkinId;
  name: string;
  tagline: string;
  hullColor: number;
  trimColor: number;
  glowColor: number;
  cssPrimary: string;
  cssAccent: string;
}

export interface ShipPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  invincible: number;
  boost: number;
  boostCooldown: number;
  thrusting: boolean;
  boosting: boolean;
}

export interface SpaceBullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  life: number;
  maxLife: number;
  fromEnemy: boolean;
  color: number;
  grazed: boolean;
}

export interface SpaceAsteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  size: number;
  gen: number;
  variant: number;
  col: number;
  hp: number;
  hitFlash: number;
}

export interface SpaceEnemy {
  id: number;
  type: "scout" | "gunship";
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  hitFlash: number;
}

export interface SpaceBoss {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  teleTimer: number;
  teleTargetX: number | null;
  teleTargetY: number | null;
  teleWarnTimer: number;
  shieldTimer: number;
  wave: number;
  hitFlash: number;
}

export interface SpacePowerup {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  r: number;
  pu: (typeof PU_TYPES)[number];
  life: number;
  maxLife: number;
}

export interface SpaceParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
  additive: boolean;
}

export interface SpaceDebris {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  av: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface SpaceShockwave {
  id: number;
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface SpaceCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: number;
  scale: number;
  life: number;
  maxLife: number;
}

export type SpaceMarineEvent =
  | { type: "laser" }
  | { type: "triShot" }
  | { type: "boost" }
  | { type: "asteroidBreak"; size: number }
  | { type: "enemyBoom"; isGunship: boolean }
  | { type: "bossBoom" }
  | { type: "smartBomb" }
  | { type: "powerup"; id: string }
  | { type: "shieldAbsorb" }
  | { type: "graze" }
  | { type: "hit" }
  | { type: "waveClear" }
  | { type: "bossAppear" }
  | { type: "upgrade" }
  | { type: "win" }
  | { type: "gameover" };

export interface SpaceMarineInput {
  turnAxis: number; // -1..1
  thrust: boolean;
  reverse: boolean;
  strafeAxis: number; // -1..1
  moveVectorActive: boolean;
  moveVectorX: number;
  moveVectorY: number;
  aimAngle: number | null;
  fire: boolean;
  boost: boolean;
  smartBomb: boolean;
}

export interface SpaceMarineRunSummary {
  outcome: "win" | "gameover";
  score: number;
  bestScore: number;
  isNewBest: boolean;
  wave: number;
  enemiesDestroyed: number;
  asteroidsCleared: number;
  bossesDefeated: number;
  peakCombo: number;
  powerupsCollected: number;
  duration: number;
  timestamp: number;
}

export interface SpaceMarineHighScore {
  id: string;
  score: number;
  wave: number;
  outcome: "win" | "gameover";
  enemiesDestroyed: number;
  peakCombo: number;
  skinId: ShipSkinId;
  dateIso: string;
}

export interface SpaceMarineHudSnapshot {
  phase: SpaceMarinePhase;
  score: number;
  bestScore: number;
  wave: number;
  maxWaves: number;
  lives: number;
  maxLives: number;
  multiplier: number;
  combo: number;
  comboTimer: number;
  ammo: number;
  maxAmmo: number;
  bombs: number;
  boostCooldown: number;
  bossHp: number;
  bossMaxHp: number;
  showBoss: boolean;
  activePU: Record<string, number>;
  upgrades: Record<string, number>;
  announceText: string;
  announceOpacity: number;
  minimapEntities: {
    asteroids: Array<{ x: number; y: number }>;
    enemies: Array<{ x: number; y: number }>;
    boss: { x: number; y: number } | null;
    powerups: Array<{ x: number; y: number; color: string }>;
    player: { x: number; y: number; rot: number };
  };
  runSummary: SpaceMarineRunSummary | null;
}
