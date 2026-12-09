export type GamePhase = "title" | "playing" | "paused" | "gameover";

export type SkinId = "prism" | "solar" | "nebula" | "emerald";

export type KeyboardSteerMode = "directional" | "rotational";

export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  boost: string;
  pause: string;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  mouseSteer: boolean;
  keyboardMode: KeyboardSteerMode;
  screenShake: number; // 0 to 1
  highContrastHazards: boolean;
  showMinimap: boolean;
  showTouchControls: "auto" | "always" | "off";
  skinId: SkinId;
  keyBindings: KeyBindings;
}

export interface SkinDefinition {
  id: SkinId;
  name: string;
  tagline: string;
  headColor: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  glowColor: number;
  eyeColor: number;
  cssPrimary: string;
  cssAccent: string;
}

export type FoodKind =
  | "mote"
  | "hyperMote"
  | "comet"
  | "asteroidSmall"
  | "asteroidLarge"
  | "moon"
  | "bounty";

export interface FoodItem {
  id: number;
  kind: FoodKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  massValue: number;
  scoreValue: number;
  boostValue: number;
  minLengthToSwallow: number;
  hp: number;
  maxHp: number;
  color: number;
  accentColor: number;
  rotation: number;
  rotSpeed: number;
  pulsePhase: number;
  ttl: number; // -1 for persistent
  chipCooldown: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface WormSegment {
  x: number;
  y: number;
  angle: number;
  radius: number;
}

export type AiPersonality = "forager" | "hunter" | "opportunist";

export interface WormEntity {
  id: number;
  name: string;
  isPlayer: boolean;
  alive: boolean;
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  mass: number;
  length: number;
  score: number;
  bountyCaptures: number;
  crownTime: number;
  boostEnergy: number;
  maxBoost: number;
  boosting: boolean;
  boostCooldown: number;
  spawnShield: number;
  severInvuln: number;
  headRadius: number;
  mouthOpen: number;
  headColor: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  glowColor: number;
  eyeColor: number;
  trail: TrailPoint[];
  segments: WormSegment[];
  aiPersonality: AiPersonality;
  aiRetargetTimer: number;
  aiWanderAngle: number;
  aiFleeTimer: number;
}

export interface HazardMine {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  coreRadius: number;
  triggerRadius: number;
  blastRadius: number;
  armTimer: number; // -1 idle, >= 0 counting down to detonation
  armDuration: number;
  detonatedTimer: number;
  pulsePhase: number;
  nearMissedPlayer: boolean;
  survivedByPlayer: boolean;
  playerTriggered: boolean;
}

export interface SolarFlare {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  halfWidth: number;
  state: "telegraph" | "active" | "fading";
  timer: number;
  telegraphDuration: number;
  activeDuration: number;
  fadeDuration: number;
  nearMissedPlayer: boolean;
  survivedByPlayer: boolean;
}

export interface BlackHoleEddy {
  id: number;
  x: number;
  y: number;
  coreRadius: number;
  pullRadius: number;
  pullStrength: number;
  rotation: number;
  life: number;
  maxLife: number;
  nearMissedPlayer: boolean;
  playerWasInside: boolean;
  survivedByPlayer: boolean;
}

export interface SimParticle {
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

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  id: number;
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface SimEvent {
  type:
    | "eat"
    | "comet"
    | "crunch"
    | "moonChip"
    | "sever"
    | "nearMiss"
    | "crownSteal"
    | "crownEvent"
    | "milestone"
    | "flareWarn"
    | "flareBlast"
    | "mineWarn"
    | "mineBlast"
    | "death"
    | "boostStart";
  intensity?: number;
  combo?: number;
  text?: string;
  subtext?: string;
}

export interface ControlInput {
  hasDirectionalInput: boolean;
  steerAngle: number;
  turnAxis: number; // -1..1 for rotational steering
  boosting: boolean;
}

export interface LeaderboardEntry {
  id: number;
  name: string;
  score: number;
  length: number;
  isPlayer: boolean;
  hasCrown: boolean;
  color: string;
}

export interface RunSummary {
  score: number;
  bestScore: number;
  isNewBestScore: boolean;
  length: number;
  bestLength: number;
  isNewBestLength: boolean;
  mass: number;
  bountyCaptures: number;
  crownTime: number;
  hazardsSurvived: number;
  duration: number;
  peakIntensity: number;
  causeOfDeath: string;
  timestamp: number;
}

export interface HighScoreRecord {
  id: string;
  score: number;
  length: number;
  mass: number;
  bountyCaptures: number;
  crownTime: number;
  hazardsSurvived: number;
  skinId: SkinId;
  dateIso: string;
}

export interface MinimapBlip {
  x: number;
  y: number;
  kind:
    | "player"
    | "crown"
    | "rivalLarge"
    | "rivalSmall"
    | "moon"
    | "eddy"
    | "flare";
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  length: number;
  bestLength: number;
  mass: number;
  boostEnergy: number;
  maxBoost: number;
  boosting: boolean;
  hasCrown: boolean;
  crownOwnerName: string | null;
  crownEventActive: boolean;
  crownEventTimer: number;
  crownTime: number;
  bountyCaptures: number;
  hazardsSurvived: number;
  intensity: number;
  intensityProgress: number;
  boundaryWarning: boolean;
  spawnShield: number;
  playerRank: number;
  totalContenders: number;
  leaderboard: LeaderboardEntry[];
  activeBanner: {
    title: string;
    subtitle: string;
    tone: "gold" | "cyan" | "rose";
  } | null;
  minimapBlips: MinimapBlip[];
  playerAngle: number;
  arenaRadius: number;
  runSummary: RunSummary | null;
}
