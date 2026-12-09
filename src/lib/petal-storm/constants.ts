import type {
  DifficultyId,
  GardenDef,
  GardenId,
  PetalHighScore,
  PetalSettings,
  PowerupKind,
} from "@/types/petal-storm";

export const PS_W = 860;
export const PS_H = 660;

export const GARDENS: Record<GardenId, GardenDef> = {
  1: {
    id: 1,
    name: "Aurora Lotus Reef",
    subtitle: "Luminous sea-mint currents & drifting spore blooms",
    guardianName: "AURELIA",
    guardianTitle: "Lotus Sentinel",
    hazardLabel: "Spore Bloom Mines",
    bgColor: 0x05101d,
    nebulaColors: [0x0b3b4e, 0x164e63, 0x134e4a],
    accentColor: 0x5eead4,
    cssAccent: "#5eead4",
    cssBg: "from-teal-500/20 to-cyan-500/10",
    wingCount: 4,
    wingColorA: 0x2dd4bf,
    wingColorB: 0xfde68a,
  },
  2: {
    id: 2,
    name: "Crimson Rose Nebula",
    subtitle: "Velvet thorn corridors & rose-lattice cruisers",
    guardianName: "VELORIS",
    guardianTitle: "Thorn Seraph",
    hazardLabel: "Crimson Vine Beams",
    bgColor: 0x150618,
    nebulaColors: [0x581c45, 0x701a3c, 0x3b0764],
    accentColor: 0xfb7185,
    cssAccent: "#fb7185",
    cssBg: "from-rose-500/20 to-fuchsia-500/10",
    wingCount: 6,
    wingColorA: 0xf43f5e,
    wingColorB: 0xfdba74,
  },
  3: {
    id: 3,
    name: "Astral Orchid Sanctum",
    subtitle: "Starlight vortices & the Empress of Six Petals",
    guardianName: "NYXALIA",
    guardianTitle: "Orchid Sovereign",
    hazardLabel: "Chrono Vortex Blooms",
    bgColor: 0x09061d,
    nebulaColors: [0x31105e, 0x1e1b4b, 0x4c1d95],
    accentColor: 0xc4b5fd,
    cssAccent: "#c4b5fd",
    cssBg: "from-violet-500/20 to-indigo-500/10",
    wingCount: 8,
    wingColorA: 0xc084fc,
    wingColorB: 0x67e8f9,
  },
};

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  desc: string;
  lives: number;
  bulletSpeedScale: number;
  bulletDensityDelta: number;
  slowRechargeScale: number;
  scoreMult: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  breeze: {
    id: "breeze",
    label: "Breeze (Assist)",
    desc: "5 lives, gentler bullet speed & faster Slow-Time recharge",
    lives: 5,
    bulletSpeedScale: 0.78,
    bulletDensityDelta: -1,
    slowRechargeScale: 1.4,
    scoreMult: 0.85,
  },
  arcade: {
    id: "arcade",
    label: "Arcade",
    desc: "Balanced bullet-hell choreography & classic 3-life chase",
    lives: 3,
    bulletSpeedScale: 1.0,
    bulletDensityDelta: 0,
    slowRechargeScale: 1.0,
    scoreMult: 1.0,
  },
  tempest: {
    id: "tempest",
    label: "Tempest",
    desc: "Denser petal storms, faster waves & 1.5× score bonus",
    lives: 3,
    bulletSpeedScale: 1.18,
    bulletDensityDelta: 2,
    slowRechargeScale: 0.85,
    scoreMult: 1.5,
  },
};

export const POWERUP_INFO: Record<
  PowerupKind,
  { label: string; short: string; color: number; desc: string }
> = {
  lance: {
    label: "PEARL LANCE",
    short: "LN",
    color: 0x67e8f9,
    desc: "Twin piercing pearl beams shred guardians & weak points",
  },
  drones: {
    label: "BLOOM DRONES",
    short: "DR",
    color: 0xfde047,
    desc: "3 orbiting drones auto-fire homing pearl darts",
  },
  shield: {
    label: "SHIELD BLOSSOM",
    short: "SH",
    color: 0x5eead4,
    desc: "Petal mandala absorbs hits & converts nearby danger",
  },
  burst: {
    label: "STORM BURST",
    short: "SB",
    color: 0xf472b6,
    desc: "Shockwave converts enemy bullets into Radiant Pearls",
  },
};

export const DEFAULT_PETAL_SETTINGS: PetalSettings = {
  masterVolume: 0.75,
  musicVolume: 0.48,
  sfxVolume: 0.8,
  muted: false,
  difficulty: "arcade",
  autoFire: true,
  mouseFollow: false,
  screenShake: 0.85,
  highContrastBullets: false,
  showTouchControls: "auto",
  keyBindings: {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
    fire: "KeyZ",
    slowTime: "ShiftLeft",
    powerUp: "Space",
    pause: "Escape",
  },
};

const PS_SETTINGS_KEY = "petalstorm_settings_v1";
const PS_SCORES_KEY = "petalstorm_scores_v1";
const PS_UNLOCKED_KEY = "petalstorm_unlocked_v1";
const PS_TUTORIAL_KEY = "petalstorm_tutorial_v1";

export function loadPetalSettings(): PetalSettings {
  if (typeof window === "undefined") return DEFAULT_PETAL_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PS_SETTINGS_KEY);
    if (!raw) return DEFAULT_PETAL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PetalSettings>;
    return {
      ...DEFAULT_PETAL_SETTINGS,
      ...parsed,
      keyBindings: {
        ...DEFAULT_PETAL_SETTINGS.keyBindings,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return DEFAULT_PETAL_SETTINGS;
  }
}

export function savePetalSettings(s: PetalSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PS_SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore
  }
}

export function loadPetalScores(): PetalHighScore[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PS_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PetalHighScore[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePetalScore(rec: PetalHighScore): PetalHighScore[] {
  const existing = loadPetalScores();
  const next = [...existing, rec]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PS_SCORES_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function loadUnlockedGarden(): GardenId {
  if (typeof window === "undefined") return 1;
  try {
    const v = Number.parseInt(
      window.localStorage.getItem(PS_UNLOCKED_KEY) ?? "1",
      10,
    );
    if (v >= 3) return 3;
    if (v === 2) return 2;
    return 1;
  } catch {
    return 1;
  }
}

export function unlockGarden(id: GardenId): GardenId {
  const current = loadUnlockedGarden();
  const next = Math.max(current, id) as GardenId;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PS_UNLOCKED_KEY, String(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function hasSeenPetalTutorial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PS_TUTORIAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function markPetalTutorialSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PS_TUTORIAL_KEY, "1");
  } catch {
    // Ignore
  }
}

export function formatPetalKey(code: string): string {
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
