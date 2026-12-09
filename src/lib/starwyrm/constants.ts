import type {
  AiPersonality,
  GameSettings,
  HighScoreRecord,
  SkinDefinition,
  SkinId,
} from "@/types/starwyrm";

export const ARENA_RADIUS = 2250;
export const BOUNDARY_WARNING_DISTANCE = 280;
export const TRAIL_STEP_PX = 5;
export const MAX_RENDERED_SEGMENTS = 240;

export const BASE_SPEED = 278;
export const BOOST_SPEED = 515;
export const BOOST_DRAIN_PER_SEC = 34;
export const BOOST_REGEN_PER_SEC = 9.5;
export const MIN_BOOST_TO_START = 12;

export const RIVAL_COUNT = 7;

export const SKINS: Record<SkinId, SkinDefinition> = {
  prism: {
    id: "prism",
    name: "Astral Prism",
    tagline: "Radiant cyan & sapphire plasma coils",
    headColor: 0x9efeff,
    primaryColor: 0x22e8ff,
    secondaryColor: 0x3b82f6,
    accentColor: 0xfef08a,
    glowColor: 0x38bdf8,
    eyeColor: 0x051026,
    cssPrimary: "#22e8ff",
    cssAccent: "#fef08a",
  },
  solar: {
    id: "solar",
    name: "Helios Flare",
    tagline: "Molten amber & crimson corona scales",
    headColor: 0xfff3b0,
    primaryColor: 0xff9f1c,
    secondaryColor: 0xf43f5e,
    accentColor: 0xffffff,
    glowColor: 0xfb923c,
    eyeColor: 0x2b0912,
    cssPrimary: "#ff9f1c",
    cssAccent: "#f43f5e",
  },
  nebula: {
    id: "nebula",
    name: "Nebula Orchid",
    tagline: "Electric magenta & ultraviolet stardust",
    headColor: 0xf9a8d4,
    primaryColor: 0xe879f9,
    secondaryColor: 0x7c3aed,
    accentColor: 0x67e8f9,
    glowColor: 0xd946ef,
    eyeColor: 0x1e0738,
    cssPrimary: "#e879f9",
    cssAccent: "#67e8f9",
  },
  emerald: {
    id: "emerald",
    name: "Comet Jade",
    tagline: "Bioluminescent mint & teal comet stream",
    headColor: 0xbbf7d0,
    primaryColor: 0x34d399,
    secondaryColor: 0x0d9488,
    accentColor: 0xfde047,
    glowColor: 0x10b981,
    eyeColor: 0x052019,
    cssPrimary: "#34d399",
    cssAccent: "#fde047",
  },
};

export interface RivalArchetype {
  name: string;
  personality: AiPersonality;
  headColor: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  glowColor: number;
  eyeColor: number;
  cssColor: string;
}

export const RIVAL_ARCHETYPES: RivalArchetype[] = [
  {
    name: "Solaris Viper",
    personality: "hunter",
    headColor: 0xffd166,
    primaryColor: 0xf97316,
    secondaryColor: 0xdc2626,
    accentColor: 0xfef08a,
    glowColor: 0xfb923c,
    eyeColor: 0x240707,
    cssColor: "#f97316",
  },
  {
    name: "Void Eel",
    personality: "opportunist",
    headColor: 0xc4b5fd,
    primaryColor: 0x8b5cf6,
    secondaryColor: 0x4338ca,
    accentColor: 0x38bdf8,
    glowColor: 0xa78bfa,
    eyeColor: 0x0f0728,
    cssColor: "#8b5cf6",
  },
  {
    name: "Ion Centipede",
    personality: "forager",
    headColor: 0xa5f3fc,
    primaryColor: 0x06b6d4,
    secondaryColor: 0x0284c7,
    accentColor: 0x6ee7b7,
    glowColor: 0x22d3ee,
    eyeColor: 0x041e2e,
    cssColor: "#06b6d4",
  },
  {
    name: "Nova Drake",
    personality: "hunter",
    headColor: 0xfecdd3,
    primaryColor: 0xf43f5e,
    secondaryColor: 0x9f1239,
    accentColor: 0xfdba74,
    glowColor: 0xfb7185,
    eyeColor: 0x280510,
    cssColor: "#f43f5e",
  },
  {
    name: "Cryo Leech",
    personality: "forager",
    headColor: 0xd9f99d,
    primaryColor: 0x84cc16,
    secondaryColor: 0x15803d,
    accentColor: 0xa7f3d0,
    glowColor: 0xa3e635,
    eyeColor: 0x0b2108,
    cssColor: "#84cc16",
  },
  {
    name: "Quasar Krait",
    personality: "opportunist",
    headColor: 0xfde68a,
    primaryColor: 0xeab308,
    secondaryColor: 0xb45309,
    accentColor: 0xfffbeb,
    glowColor: 0xfacc15,
    eyeColor: 0x271504,
    cssColor: "#eab308",
  },
  {
    name: "Aether Fang",
    personality: "hunter",
    headColor: 0xf5d0fe,
    primaryColor: 0xd946ef,
    secondaryColor: 0x86198f,
    accentColor: 0xfef08a,
    glowColor: 0xe879f9,
    eyeColor: 0x27052c,
    cssColor: "#d946ef",
  },
  {
    name: "Pulsar Mamba",
    personality: "opportunist",
    headColor: 0x99f6e4,
    primaryColor: 0x14b8a6,
    secondaryColor: 0x115e59,
    accentColor: 0x67e8f9,
    glowColor: 0x2dd4bf,
    eyeColor: 0x042420,
    cssColor: "#14b8a6",
  },
];

export interface MilestoneDef {
  length: number;
  title: string;
  subtitle: string;
}

export const LENGTH_MILESTONES: MilestoneDef[] = [
  {
    length: 24,
    title: "STARBORN",
    subtitle: "Length 24 reached — hunting smaller rivals!",
  },
  {
    length: 45,
    title: "COMET STALKER",
    subtitle: "Length 45 — crystal asteroids & moons await",
  },
  {
    length: 75,
    title: "NEBULA PREDATOR",
    subtitle: "Length 75 — rivals fear your coil",
  },
  {
    length: 115,
    title: "VOID LEVIATHAN",
    subtitle: "Length 115 — galaxy-class serpent",
  },
  {
    length: 165,
    title: "SUPERNOVA WYRM",
    subtitle: "Length 165 — apex celestial terror!",
  },
  {
    length: 230,
    title: "GALACTIC SOVEREIGN",
    subtitle: "Length 230+ — legendary cosmic run!",
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.5,
  sfxVolume: 0.8,
  muted: false,
  mouseSteer: true,
  keyboardMode: "directional",
  screenShake: 0.85,
  highContrastHazards: false,
  showMinimap: true,
  showTouchControls: "auto",
  skinId: "prism",
  keyBindings: {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
    boost: "Space",
    pause: "Escape",
  },
};

const SETTINGS_KEY = "starwyrm_settings_v1";
const HIGHSCORES_KEY = "starwyrm_highscores_v1";
const TUTORIAL_SEEN_KEY = "starwyrm_tutorial_seen_v1";

export function loadSettings(): GameSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      keyBindings: {
        ...DEFAULT_SETTINGS.keyBindings,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHighScores(): HighScoreRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HIGHSCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HighScoreRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHighScore(record: HighScoreRecord): HighScoreRecord[] {
  const existing = loadHighScores();
  const next = [...existing, record]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function hasSeenTutorial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markTutorialSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
  } catch {
    // Ignore
  }
}

export function formatKeyLabel(code: string): string {
  if (code === "Space") return "Space";
  if (code === "Escape") return "Esc";
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  if (code === "ArrowUp") return "↑";
  if (code === "ArrowDown") return "↓";
  if (code === "ArrowLeft") return "←";
  if (code === "ArrowRight") return "→";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}
