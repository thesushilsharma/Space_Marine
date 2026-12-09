export type PetalPhase =
  | "title"
  | "playing"
  | "paused"
  | "stageClear"
  | "gameover"
  | "victory";

export type GardenId = 1 | 2 | 3;

export type DifficultyId = "breeze" | "arcade" | "tempest";

export type PowerupKind = "lance" | "drones" | "shield" | "burst";

export interface PetalKeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  fire: string;
  slowTime: string;
  powerUp: string;
  pause: string;
}

export interface PetalSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  difficulty: DifficultyId;
  autoFire: boolean;
  mouseFollow: boolean;
  screenShake: number;
  highContrastBullets: boolean;
  showTouchControls: "auto" | "always" | "off";
  keyBindings: PetalKeyBindings;
}

export interface GardenDef {
  id: GardenId;
  name: string;
  subtitle: string;
  guardianName: string;
  guardianTitle: string;
  hazardLabel: string;
  bgColor: number;
  nebulaColors: [number, number, number];
  accentColor: number;
  cssAccent: string;
  cssBg: string;
  wingCount: number;
  wingColorA: number;
  wingColorB: number;
}

export interface PetalPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hitboxRadius: number;
  grazeRadius: number;
  invincible: number; // seconds
  slowTimeActive: boolean;
  slowMeter: number; // 0..100
  resonance: number; // 0..100
  activeLance: number; // seconds remaining
  activeDrones: number; // seconds remaining
  shieldPetals: number; // 0..3 hits or timer
  activeShieldTimer: number;
  fireCooldown: number;
  droneAngle: number;
  tilt: number;
}

export type BulletShape = "orb" | "petal" | "diamond" | "lance";

export interface PetalBullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  r: number;
  fromEnemy: boolean;
  shape: BulletShape;
  color: number;
  rot: number;
  life: number;
  maxLife: number;
  damage: number;
  piercing: boolean;
  grazed: boolean;
}

export type EnemyArchetype =
  | "wisp"
  | "jelly"
  | "moth"
  | "striker"
  | "censer"
  | "butterfly"
  | "choir";

export interface PetalEnemy {
  id: number;
  kind: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  phaseTimer: number;
  spinAngle: number;
  hitFlash: number;
  pearlDrop: number;
  scoreValue: number;
}

export interface GuardianWeakPoint {
  id: string;
  offsetX: number;
  offsetY: number;
  r: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  hitFlash: number;
}

export interface PetalGuardian {
  gardenId: GardenId;
  name: string;
  title: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  r: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  maxPhases: number;
  wingCount: number;
  wingSpread: number;
  wingPulse: number;
  patternTimer: number;
  spiralAngle: number;
  hitFlash: number;
  invulnTimer: number;
  weakPoints: GuardianWeakPoint[];
}

export interface GardenHazard {
  id: number;
  kind: "sporeMine" | "vineBeam" | "chronoEddy";
  x: number;
  y: number;
  x2: number;
  y2: number;
  r: number;
  state: "telegraph" | "active" | "fading";
  timer: number;
  maxTimer: number;
  rotation: number;
}

export interface RadiantPearl {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  isLarge: boolean;
  life: number;
}

export interface BloomPickup {
  id: number;
  kind: PowerupKind;
  x: number;
  y: number;
  vy: number;
  r: number;
  life: number;
  pulse: number;
}

export interface PetalParticle {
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
  rot: number;
  rotSpeed: number;
  isPetal: boolean;
}

export interface PetalShockwave {
  id: number;
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface PetalCallout {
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

export type PetalEvent =
  | { type: "shoot"; isLance: boolean }
  | { type: "pearl" }
  | { type: "graze" }
  | { type: "slowEnter" }
  | { type: "powerup"; kind: PowerupKind }
  | { type: "burst" }
  | { type: "enemyPop" }
  | { type: "hazardWarn" }
  | { type: "hazardFire" }
  | { type: "guardianArrive" }
  | { type: "guardianPhase" }
  | { type: "guardianDefeat" }
  | { type: "shieldAbsorb" }
  | { type: "hit" }
  | { type: "stageClear" }
  | { type: "victory" }
  | { type: "gameover" };

export interface PetalInput {
  moveX: number; // -1..1
  moveY: number; // -1..1
  fire: boolean;
  slowTime: boolean;
  activatePower: boolean;
}

export interface StageRunStats {
  gardenId: GardenId;
  gardenName: string;
  outcome: "stageClear" | "victory" | "gameover";
  score: number;
  bestScore: number;
  isNewBest: boolean;
  pearls: number;
  grazes: number;
  peakCombo: number;
  clearTime: number;
  livesRemaining: number;
  rank: "S" | "A" | "B" | "C";
  timestamp: number;
}

export interface PetalHighScore {
  id: string;
  score: number;
  gardenId: GardenId;
  difficulty: DifficultyId;
  pearls: number;
  rank: "S" | "A" | "B" | "C";
  outcome: "stageClear" | "victory" | "gameover";
  dateIso: string;
}

export interface PetalHudSnapshot {
  phase: PetalPhase;
  gardenId: GardenId;
  gardenName: string;
  gardenSubtitle: string;
  score: number;
  bestScore: number;
  pearls: number;
  grazes: number;
  combo: number;
  multiplier: number;
  lives: number;
  maxLives: number;
  slowMeter: number;
  slowTimeActive: boolean;
  resonance: number;
  activeLance: number;
  activeDrones: number;
  shieldPetals: number;
  stageTime: number;
  stageProgress: number; // 0..1 until guardian
  guardian: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
    maxPhases: number;
  } | null;
  banner: {
    title: string;
    subtitle: string;
    tone: "pearl" | "rose" | "gold";
  } | null;
  runStats: StageRunStats | null;
}
