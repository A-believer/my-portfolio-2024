export const MAX_LIVES = 3;
export const MAX_LEVEL = 100;
export const STORAGE_KEY = "david_abolade_2026_asteroids_profile_v1";
export const LEGACY_STORAGE_KEY = "portfolio_asteroids_profile_v1";

export function isDesktopDevice() {
  if (typeof window === "undefined") return false;
  const wideEnough = window.innerWidth >= 768;
  const coarsePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  return wideEnough && !coarsePointer;
}

export const GAME_PALETTES = {
  dark: {
    hullFill: "#26262B",
    hullStroke: "#F4F4F5",
    wingFill: "#18181D",
    wingTrim: "#34D399",
    canopyStart: "#38BDF8",
    canopyEnd: "#0284C7",
    thrusterOuter: "#F97316",
    thrusterCore: "#FEF08A",
    bolt: "#34D399",
    rapidBolt: "#FBBF24",
    pierceBolt: "#38BDF8",
    homingBolt: "#FB7185",
    blastBolt: "#C084FC",
    enemyBolt: "#F43F5E",
    asteroidFill: "rgba(161, 161, 170, 0.08)",
    asteroidStroke: "#A1A1AA",
    armoredStroke: "#E4E4E7",
    bossStroke: "#F59E0B",
    enemyFill: "#271722",
    enemyStroke: "#FB7185",
    shield: "#38BDF8",
    popupStroke: "rgba(10, 10, 14, 0.9)",
    popupText: "#34D399",
    domExplosion: ["#EDEDED", "#F59E0B", "#34D399"],
    rockExplosion: ["#EDEDED", "#A1A1AA", "#FCD34D"],
  },
  light: {
    hullFill: "#E4E4E7",
    hullStroke: "#18181B",
    wingFill: "#D4D4D8",
    wingTrim: "#059669",
    canopyStart: "#0EA5E9",
    canopyEnd: "#0369A1",
    thrusterOuter: "#EA580C",
    thrusterCore: "#FDE047",
    bolt: "#059669",
    rapidBolt: "#D97706",
    pierceBolt: "#0284C7",
    homingBolt: "#E11D48",
    blastBolt: "#9333EA",
    enemyBolt: "#DC2626",
    asteroidFill: "rgba(82, 82, 91, 0.09)",
    asteroidStroke: "#52525B",
    armoredStroke: "#18181B",
    bossStroke: "#D97706",
    enemyFill: "#FFE4E6",
    enemyStroke: "#E11D48",
    shield: "#0284C7",
    popupStroke: "rgba(250, 249, 246, 0.94)",
    popupText: "#059669",
    domExplosion: ["#18181B", "#EA580C", "#059669"],
    rockExplosion: ["#18181B", "#52525B", "#D97706"],
  },
  tecno: {
    hullFill: "#0D1528",
    hullStroke: "#00F0FF",
    wingFill: "#070B18",
    wingTrim: "#FF2A85",
    canopyStart: "#CCFF00",
    canopyEnd: "#00F0FF",
    thrusterOuter: "#FF2A85",
    thrusterCore: "#CCFF00",
    bolt: "#CCFF00",
    rapidBolt: "#FFAA00",
    pierceBolt: "#00F0FF",
    homingBolt: "#FF2A85",
    blastBolt: "#D946EF",
    enemyBolt: "#FF2A85",
    asteroidFill: "rgba(0, 240, 255, 0.08)",
    asteroidStroke: "#00F0FF",
    armoredStroke: "#CCFF00",
    bossStroke: "#FF2A85",
    enemyFill: "#1F0A1B",
    enemyStroke: "#FF2A85",
    shield: "#00F0FF",
    popupStroke: "rgba(5, 5, 11, 0.92)",
    popupText: "#CCFF00",
    domExplosion: ["#00F0FF", "#CCFF00", "#FF2A85"],
    rockExplosion: ["#00F0FF", "#FF2A85", "#CCFF00"],
  },
};

export const WEAPON_TIERS = [
  {
    tier: 1,
    name: "Pulse Blaster",
    shortName: "T1 Pulse",
    cooldownMs: 155,
    speed: 9.5,
    damage: 1,
    angles: [0],
  },
  {
    tier: 2,
    name: "Twin Cannons",
    shortName: "T2 Twin",
    cooldownMs: 145,
    speed: 10,
    damage: 1,
    parallelOffsets: [-6, 6],
  },
  {
    tier: 3,
    name: "Triple Spread",
    shortName: "T3 Spread",
    cooldownMs: 135,
    speed: 10.5,
    damage: 1,
    angles: [-0.18, 0, 0.18],
  },
  {
    tier: 4,
    name: "Quad Plasma",
    shortName: "T4 Quad",
    cooldownMs: 125,
    speed: 11.2,
    damage: 1.35,
    angles: [-0.24, -0.05, 0.05, 0.24],
  },
  {
    tier: 5,
    name: "Hyper Nova",
    shortName: "T5 Nova",
    cooldownMs: 115,
    speed: 12,
    damage: 1.6,
    angles: [-0.3, -0.15, 0, 0.15, 0.3],
    miniSplash: true,
  },
];

export const SPECIAL_WEAPONS = {
  rapid: {
    key: "rapid",
    label: "Rapid Overdrive",
    shortLabel: "RAPID",
    durationMs: 13000,
    colorKey: "rapidBolt",
  },
  pierce: {
    key: "pierce",
    label: "Rail Piercer",
    shortLabel: "PIERCE",
    durationMs: 12500,
    colorKey: "pierceBolt",
  },
  homing: {
    key: "homing",
    label: "Seeker Missiles",
    shortLabel: "HOMING",
    durationMs: 13500,
    colorKey: "homingBolt",
  },
  blast: {
    key: "blast",
    label: "Nova Blast",
    shortLabel: "BLAST",
    durationMs: 12000,
    colorKey: "blastBolt",
  },
};

export const PICKUP_TYPES = {
  power: {
    key: "power",
    badge: "PWR",
    color: "#34D399",
    description: "Upgrade primary cannon tier",
  },
  rapid: {
    key: "rapid",
    badge: "RPD",
    color: "#FBBF24",
    description: "2x fire rate overdrive",
  },
  pierce: {
    key: "pierce",
    badge: "PRC",
    color: "#38BDF8",
    description: "Piercing railgun beams",
  },
  homing: {
    key: "homing",
    badge: "HOM",
    color: "#FB7185",
    description: "Heat-seeking missiles",
  },
  blast: {
    key: "blast",
    badge: "BST",
    color: "#C084FC",
    description: "Explosive AoE plasma rounds",
  },
  shield: {
    key: "shield",
    badge: "SHD",
    color: "#22D3EE",
    description: "Absorbs next collision",
  },
  life: {
    key: "life",
    badge: "+♥",
    color: "#F43F5E",
    description: "Restore 1 heart",
  },
};

export function getLevelTierName(level) {
  if (level >= 100) return "OMEGA";
  if (level >= 86) return "Apex";
  if (level >= 66) return "Vanguard";
  if (level >= 46) return "Commander";
  if (level >= 26) return "Ace";
  if (level >= 11) return "Pilot";
  return "Cadet";
}

export function getLevelConfig(rawLevel, options = {}) {
  const level = Math.max(1, Math.min(MAX_LEVEL, Math.round(Number(rawLevel) || 1)));
  const isDesktop = Boolean(options?.isDesktop);
  const tierName = getLevelTierName(level);
  const asteroidCount = isDesktop
    ? Math.min(24, Math.round(5 + (level - 1) * 0.2))
    : Math.min(18, Math.round(3 + (level - 1) * 0.15));
  const speedMult = isDesktop
    ? Number((1.12 + (level - 1) * 0.022).toFixed(3))
    : Number((0.82 + (level - 1) * 0.0185).toFixed(3));
  const armoredChance = isDesktop
    ? level < 5
      ? 0
      : Math.min(0.65, (level - 4) * 0.009)
    : level < 8
    ? 0
    : Math.min(0.58, (level - 7) * 0.008);
  const maxArmorHp = level < 20 ? 2 : level < 55 ? 3 : 4;
  const enemyCount = isDesktop
    ? level < 6
      ? 0
      : level < 22
      ? 1
      : level < 48
      ? 2
      : level < 78
      ? 3
      : 4
    : level < 10
    ? 0
    : level < 30
    ? 1
    : level < 60
    ? 2
    : level < 90
    ? 3
    : 4;
  const enemyFireIntervalMs = isDesktop
    ? Math.max(780, 2250 - level * 16)
    : Math.max(950, 2600 - level * 16);
  const isBossLevel = level % 10 === 0;
  const bossHp = level === 100 ? 60 : Math.round(10 + level * 0.35);
  const scoreMult = Number((1 + Math.floor((level - 1) / 5) * 0.25).toFixed(2));
  const dropChance = Math.max(0.14, 0.26 - level * 0.001);
  const droneSpeedBase = isDesktop ? 1.45 : 1.2;
  const shipAccel = isDesktop ? 0.26 : 0.23;
  const shipReverseAccel = isDesktop ? 0.19 : 0.17;
  const shipMaxSpeed = isDesktop ? 7.4 : 6.8;

  return {
    level,
    tierName,
    isDesktop,
    asteroidCount,
    speedMult,
    armoredChance,
    maxArmorHp,
    enemyCount,
    enemyFireIntervalMs,
    isBossLevel,
    bossHp,
    scoreMult,
    dropChance,
    droneSpeedBase,
    shipAccel,
    shipReverseAccel,
    shipMaxSpeed,
  };
}

const DEFAULT_PROFILE = {
  highScore: 0,
  highestLevel: 1,
  bestElementsBlasted: 0,
  lastPlayerName: "",
  updatedAt: null,
};

export function loadPlayerProfile() {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      highScore: Math.max(0, Math.floor(Number(parsed?.highScore) || 0)),
      highestLevel: Math.max(
        1,
        Math.min(MAX_LEVEL, Math.floor(Number(parsed?.highestLevel) || 1))
      ),
      bestElementsBlasted: Math.max(
        0,
        Math.floor(Number(parsed?.bestElementsBlasted) || 0)
      ),
      lastPlayerName:
        typeof parsed?.lastPlayerName === "string"
          ? parsed.lastPlayerName.slice(0, 24)
          : "",
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function savePlayerProfile(patch = {}) {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  const current = loadPlayerProfile();
  const next = {
    highScore: Math.max(
      current.highScore,
      Math.floor(Number(patch.highScore) || 0)
    ),
    highestLevel: Math.max(
      current.highestLevel,
      Math.min(MAX_LEVEL, Math.floor(Number(patch.highestLevel) || 1))
    ),
    bestElementsBlasted: Math.max(
      current.bestElementsBlasted,
      Math.floor(Number(patch.bestElementsBlasted) || 0)
    ),
    lastPlayerName:
      typeof patch.lastPlayerName === "string"
        ? patch.lastPlayerName.trim().slice(0, 24)
        : current.lastPlayerName,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or privacy mode failures
  }
  return next;
}
