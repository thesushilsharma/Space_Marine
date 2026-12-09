import type {
  ShipSkinDef,
  ShipSkinId,
  SpaceMarineHighScore,
  SpaceMarineSettings,
} from "@/types/space-marine";

export const SM_W = 1040;
export const SM_H = 620;
export const SM_MAX_WAVES = 8;

export const SHIP_SKINS: Record<ShipSkinId, ShipSkinDef> = {
  vanguard: {
    id: "vanguard",
    name: "Vanguard Cyan",
    tagline: "Classic interceptor cyan & titanium",
    hullColor: 0x22e8ff,
    trimColor: 0x38bdf8,
    glowColor: 0x00ffcc,
    cssPrimary: "#22e8ff",
    cssAccent: "#00ffcc",
  },
  solaris: {
    id: "solaris",
    name: "Solaris Strike",
    tagline: "Molten amber & crimson assault hull",
    hullColor: 0xff9f1c,
    trimColor: 0xf43f5e,
    glowColor: 0xfb923c,
    cssPrimary: "#ff9f1c",
    cssAccent: "#f43f5e",
  },
  nebula: {
    id: "nebula",
    name: "Nebula Phantom",
    tagline: "Ultraviolet plasma & rosewing trim",
    hullColor: 0xe879f9,
    trimColor: 0x818cf8,
    glowColor: 0xd946ef,
    cssPrimary: "#e879f9",
    cssAccent: "#818cf8",
  },
  emerald: {
    id: "emerald",
    name: "Jade Corsair",
    tagline: "Bioluminescent mint & gold reactor",
    hullColor: 0x34d399,
    trimColor: 0xfde047,
    glowColor: 0x10b981,
    cssPrimary: "#34d399",
    cssAccent: "#fde047",
  },
};

export const DEFAULT_SM_SETTINGS: SpaceMarineSettings = {
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  muted: false,
  mouseAim: true,
  screenShake: 0.85,
  highContrastBullets: false,
  showMinimap: true,
  showTouchControls: "auto",
  skinId: "vanguard",
  keyBindings: {
    thrust: "KeyW",
    reverse: "KeyS",
    turnLeft: "KeyA",
    turnRight: "KeyD",
    fire: "Space",
    boost: "ShiftLeft",
    bomb: "KeyB",
    pause: "Escape",
  },
};

const SM_SETTINGS_KEY = "space_marine_settings_v2";
const SM_SCORES_KEY = "space_marine_highscores_v2";
const SM_TUTORIAL_KEY = "space_marine_tutorial_v2";

export function loadSmSettings(): SpaceMarineSettings {
  if (typeof window === "undefined") return DEFAULT_SM_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SM_SETTINGS_KEY);
    if (!raw) return DEFAULT_SM_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SpaceMarineSettings>;
    return {
      ...DEFAULT_SM_SETTINGS,
      ...parsed,
      keyBindings: {
        ...DEFAULT_SM_SETTINGS.keyBindings,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return DEFAULT_SM_SETTINGS;
  }
}

export function saveSmSettings(settings: SpaceMarineSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SM_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSmHighScores(): SpaceMarineHighScore[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SM_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SpaceMarineHighScore[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSmHighScore(
  rec: SpaceMarineHighScore,
): SpaceMarineHighScore[] {
  const existing = loadSmHighScores();
  const next = [...existing, rec]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SM_SCORES_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function hasSeenSmTutorial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SM_TUTORIAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSmTutorialSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SM_TUTORIAL_KEY, "1");
  } catch {
    // Ignore
  }
}

export function formatSmKey(code: string): string {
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
