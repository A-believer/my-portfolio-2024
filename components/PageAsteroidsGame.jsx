"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "../context/ThemeContext";
import LeaderboardModal from "./LeaderboardModal";
import GameHud from "./asteroids/GameHud";
import {
  GAME_PALETTES,
  MAX_LEVEL,
  MAX_LIVES,
  PICKUP_TYPES,
  SPECIAL_WEAPONS,
  WEAPON_TIERS,
  getLevelConfig,
  isDesktopDevice,
  loadPlayerProfile,
  savePlayerProfile,
} from "./asteroids/gameConfig";
import {
  blastDomElement,
  refreshTargetRects,
  restoreAllDomElements,
  scanShootableDomTargets,
} from "./asteroids/domTargets";
import {
  drawAsteroid,
  drawBullet,
  drawEffects,
  drawEnemyDrone,
  drawPickup,
  drawSpaceship,
} from "./asteroids/renderer";

let entitySeq = 1;
function nextEntityId() {
  entitySeq += 1;
  return entitySeq;
}

function createAsteroid(
  width,
  height,
  size = "large",
  x = null,
  y = null,
  levelConfig = getLevelConfig(1),
  isBoss = false
) {
  const radius = isBoss ? 50 : size === "large" ? 30 : size === "medium" ? 18 : 10;
  let ax = x;
  let ay = y;

  if (ax === null || ay === null) {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) {
      ax = Math.random() * width;
      ay = -radius;
    } else if (edge === 1) {
      ax = width + radius;
      ay = Math.random() * height;
    } else if (edge === 2) {
      ax = Math.random() * width;
      ay = height + radius;
    } else {
      ax = -radius;
      ay = Math.random() * height;
    }
  }

  const baseSizeSpeed = isBoss
    ? 0.95
    : size === "large"
    ? 1.1
    : size === "medium"
    ? 1.65
    : 2.25;
  const speed = baseSizeSpeed * levelConfig.speedMult;
  const dir = Math.random() * Math.PI * 2;
  const vertices = isBoss ? 12 : 8 + Math.floor(Math.random() * 4);
  const offsets = Array.from({ length: vertices }, () =>
    isBoss ? 0.84 + Math.random() * 0.28 : 0.72 + Math.random() * 0.48
  );

  let maxHp = 1;
  if (isBoss) {
    maxHp = levelConfig.bossHp;
  } else if (size !== "small" && Math.random() < levelConfig.armoredChance) {
    maxHp = 2 + Math.floor(Math.random() * Math.max(1, levelConfig.maxArmorHp - 1));
  }

  return {
    id: nextEntityId(),
    x: ax,
    y: ay,
    vx: Math.cos(dir) * speed,
    vy: Math.sin(dir) * speed,
    radius,
    size,
    isBoss,
    bossLabel: isBoss
      ? levelConfig.level === MAX_LEVEL
        ? "OMEGA CORE"
        : `BOSS LV ${levelConfig.level}`
      : "",
    hp: maxHp,
    maxHp,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (isBoss ? 0.015 : 0.03),
    offsets,
  };
}

function createEnemyDrone(width, height, levelConfig, now) {
  const fromLeft = Math.random() < 0.5;
  const x = fromLeft ? -24 : width + 24;
  const y = 90 + Math.random() * Math.max(120, height - 200);
  const hp = levelConfig.level >= 55 ? 3 : levelConfig.level >= 25 ? 2 : 1;
  const baseSpeed = levelConfig.droneSpeedBase || 1.2;
  return {
    id: nextEntityId(),
    x,
    y,
    vx: (fromLeft ? 1 : -1) * (baseSpeed + Math.min(1.5, levelConfig.level * 0.015)),
    vy: (Math.random() - 0.5) * 1.1,
    radius: 15,
    hp,
    maxHp: hp,
    phase: Math.random() * Math.PI * 2,
    nextFireAt: now + 900 + Math.random() * levelConfig.enemyFireIntervalMs,
  };
}

function rollPickupType(lives) {
  const needsLife = lives < MAX_LIVES;
  const weights = [
    ["power", 28],
    ["rapid", 17],
    ["pierce", 16],
    ["homing", 16],
    ["blast", 12],
    ["shield", 7],
    ["life", needsLife ? 11 : 3],
  ];
  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [type, w] of weights) {
    r -= w;
    if (r <= 0) return type;
  }
  return "power";
}

export default function PageAsteroidsGame({ active, onClose }) {
  const { theme } = useTheme();
  const pathname = usePathname();
  const themeRef = useRef(theme);
  const canvasRef = useRef(null);
  const modifiedElsRef = useRef(new Map());
  const keysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
  });
  const touchActionRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
  });
  const mouseRef = useRef({ firing: false, x: 0, y: 0 });
  const pausedRef = useRef(false);
  const desktopModeRef = useRef(false);
  const runSummaryRef = useRef({
    score: 0,
    wave: 1,
    victory: false,
    gameOver: false,
  });

  const [desktopMode, setDesktopMode] = useState(false);
  const [startLevel, setStartLevel] = useState(1);
  const [levelPickerOpen, setLevelPickerOpen] = useState(false);
  const [modalMode, setModalMode] = useState(null); // null | "view" | "gameover"
  const [runId, setRunId] = useState(0);
  const [savedName, setSavedName] = useState("");
  const [hud, setHud] = useState({
    score: 0,
    highScore: 0,
    isNewHighScore: false,
    level: 1,
    lives: MAX_LIVES,
    combo: 1,
    elementsBlasted: 0,
    weaponTier: 1,
    activeSpecial: null,
    specialTimeLeftMs: 0,
    hasShield: false,
    victory: false,
  });

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const syncDesktopMode = () => {
      const next = isDesktopDevice();
      desktopModeRef.current = next;
      setDesktopMode(next);
    };
    syncDesktopMode();
    window.addEventListener("resize", syncDesktopMode);
    return () => window.removeEventListener("resize", syncDesktopMode);
  }, [active]);

  useEffect(() => {
    if (!active) {
      delete document.documentElement.dataset.asteroidsActive;
      return;
    }
    document.documentElement.dataset.asteroidsActive = "true";
    return () => {
      delete document.documentElement.dataset.asteroidsActive;
    };
  }, [active]);

  const restoreDomElements = useCallback(() => {
    restoreAllDomElements(modifiedElsRef.current);
  }, []);

  const handleExit = useCallback(
    (options = {}) => {
      const summary = runSummaryRef.current;
      const shouldPrompt =
        !options.suppressPrompt &&
        (Boolean(options.fromGameOver) || summary.gameOver || summary.score > 0);
      const exitPayload = {
        finished: shouldPrompt,
        score: summary.score,
        wave: summary.wave,
        victory: summary.victory,
      };
      restoreDomElements();
      setLevelPickerOpen(false);
      setModalMode(null);
      setStartLevel(1);
      runSummaryRef.current = { score: 0, wave: 1, victory: false, gameOver: false };
      onClose(exitPayload);
    },
    [onClose, restoreDomElements]
  );

  // Restore DOM if route changes while playing
  const initialPathRef = useRef(pathname);
  useEffect(() => {
    if (!active) {
      initialPathRef.current = pathname;
      return;
    }
    if (pathname !== initialPathRef.current) {
      handleExit({ suppressPrompt: true });
    }
  }, [active, pathname, handleExit]);

  // Pause simulation while modal or level selector is open
  useEffect(() => {
    pausedRef.current = Boolean(modalMode) || levelPickerOpen;
  }, [modalMode, levelPickerOpen]);

  const handlePlayAgain = useCallback(() => {
    restoreDomElements();
    setLevelPickerOpen(false);
    setModalMode(null);
    const profile = loadPlayerProfile();
    setSavedName(profile.lastPlayerName);
    setHud((prev) => ({
      ...prev,
      score: 0,
      highScore: profile.highScore,
      isNewHighScore: false,
      level: startLevel,
      lives: MAX_LIVES,
      combo: 1,
      elementsBlasted: 0,
      weaponTier: 1,
      activeSpecial: null,
      specialTimeLeftMs: 0,
      hasShield: false,
      victory: false,
    }));
    setRunId((n) => n + 1);
  }, [restoreDomElements, startLevel]);

  const handleSelectStartLevel = useCallback(
    (chosenLevel) => {
      const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.round(chosenLevel)));
      restoreDomElements();
      setStartLevel(clamped);
      setLevelPickerOpen(false);
      setModalMode(null);
      const profile = loadPlayerProfile();
      setSavedName(profile.lastPlayerName);
      setHud((prev) => ({
        ...prev,
        score: 0,
        highScore: profile.highScore,
        isNewHighScore: false,
        level: clamped,
        lives: MAX_LIVES,
        combo: 1,
        elementsBlasted: 0,
        weaponTier: 1,
        activeSpecial: null,
        specialTimeLeftMs: 0,
        hasShield: false,
        victory: false,
      }));
      setRunId((n) => n + 1);
    },
    [restoreDomElements]
  );

  useEffect(() => {
    if (!active) {
      restoreDomElements();
      return;
    }

    // Blur any focused background input/button so Space/WASD never edit background forms
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const initialProfile = loadPlayerProfile();
    setSavedName(initialProfile.lastPlayerName);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let domTargets = scanShootableDomTargets(width, height, modifiedElsRef.current);

    let lastScrollScan = 0;
    const onScrollOrResizeScan = () => {
      const nowMs = performance.now();
      if (nowMs - lastScrollScan < 180) return;
      lastScrollScan = nowMs;
      const fresh = scanShootableDomTargets(width, height, modifiedElsRef.current);
      const existingEls = new Set(domTargets.map((t) => t.el));
      for (const item of fresh) {
        if (!existingEls.has(item.el)) {
          domTargets.push(item);
        }
      }
      refreshTargetRects(domTargets);
    };

    const onResizeFull = () => {
      resize();
      onScrollOrResizeScan();
    };

    const ship = {
      x: width / 2,
      y: height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 13,
      invulnUntil: performance.now() + 1400,
    };

    let level = Math.max(1, Math.min(MAX_LEVEL, startLevel));
    let levelConfig = getLevelConfig(level, { isDesktop: desktopModeRef.current });
    let score = 0;
    const previousBest = initialProfile.highScore;
    let highScore = initialProfile.highScore;
    let isNewHighScore = false;
    let announcedNewBest = false;
    let lives = MAX_LIVES;
    let combo = 1;
    let lastHitAt = 0;
    let elementsBlasted = 0;
    let lastShotAt = 0;
    let shake = 0;
    let gameOver = false;
    let victory = false;
    runSummaryRef.current = { score: 0, wave: level, victory: false, gameOver: false };

    let weaponTier = 1;
    let activeSpecial = null;
    let specialExpiresAt = 0;
    let hasShield = false;
    let lastHudSyncAt = 0;

    const bullets = [];
    const enemyBullets = [];
    const particles = [];
    const shockwaves = [];
    const popups = [];
    const pickups = [];
    let asteroids = [];
    let enemies = [];

    const spawnLevel = (lvl, nowMs, showBanner = true) => {
      levelConfig = getLevelConfig(lvl, { isDesktop: desktopModeRef.current });
      asteroids = Array.from({ length: levelConfig.asteroidCount }, () =>
        createAsteroid(width, height, "large", null, null, levelConfig, false)
      );
      if (levelConfig.isBossLevel) {
        asteroids.push(
          createAsteroid(width, height, "large", null, null, levelConfig, true)
        );
      }
      enemies = Array.from({ length: levelConfig.enemyCount }, () =>
        createEnemyDrone(width, height, levelConfig, nowMs)
      );

      if (showBanner) {
        popups.push({
          x: width / 2,
          y: height * 0.28,
          text: levelConfig.isBossLevel
            ? `LEVEL ${lvl} · ${levelConfig.tierName.toUpperCase()} · BOSS!`
            : `LEVEL ${lvl} · ${levelConfig.tierName.toUpperCase()}`,
          life: 1.7,
          rise: 0.35,
          decay: 0.015,
          font: "700 13px monospace",
        });
      }
    };

    spawnLevel(level, performance.now(), true);

    const syncHud = (nowMs = performance.now()) => {
      lastHudSyncAt = nowMs;
      runSummaryRef.current = { score, wave: level, victory, gameOver };
      const specialTimeLeftMs =
        activeSpecial && specialExpiresAt > nowMs
          ? Math.max(0, specialExpiresAt - nowMs)
          : 0;
      setHud({
        score,
        highScore,
        isNewHighScore,
        level,
        lives,
        combo,
        elementsBlasted,
        weaponTier,
        activeSpecial: specialTimeLeftMs > 0 ? activeSpecial : null,
        specialTimeLeftMs,
        hasShield,
        victory,
      });
    };
    syncHud();

    const persistBest = () => {
      const updated = savePlayerProfile({
        highScore,
        highestLevel: level,
        bestElementsBlasted: elementsBlasted,
      });
      highScore = updated.highScore;
    };

    const spawnExplosion = (ex, ey, colors, count = 14, speedMult = 1) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= 220) particles.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = (1.2 + Math.random() * 3.8) * speedMult;
        particles.push({
          x: ex,
          y: ey,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          decay: 0.02 + Math.random() * 0.025,
          size: 1.5 + Math.random() * 2.4,
          color: colors[i % colors.length],
        });
      }
    };

    const spawnShockwave = (sx, sy, maxRadius, color, lineWidth = 2) => {
      shockwaves.push({
        x: sx,
        y: sy,
        radius: 6,
        maxRadius,
        color,
        lineWidth,
        life: 0.9,
        decay: 0.045,
      });
    };

    const maybeSpawnPickup = (px, py, force = false) => {
      if (pickups.length >= 8) return;
      if (!force && Math.random() > levelConfig.dropChance) return;
      const type = rollPickupType(lives);
      pickups.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (Math.random() - 0.5) * 0.9,
        type,
        phase: Math.random() * Math.PI * 2,
        expiresAt: performance.now() + 10500,
      });
    };

    const registerPoints = (rawPoints, px, py, labelSuffix = "") => {
      const nowMs = performance.now();
      if (nowMs - lastHitAt < 1900) {
        combo = Math.min(8, combo + 1);
      } else {
        combo = 1;
      }
      lastHitAt = nowMs;

      const pts = Math.max(1, Math.round(rawPoints * levelConfig.scoreMult * combo));
      score += pts;

      if (score > highScore) {
        highScore = score;
        isNewHighScore = true;
        if (previousBest > 0 && !announcedNewBest) {
          announcedNewBest = true;
          popups.push({
            x: width / 2,
            y: height * 0.2,
            text: "NEW PERSONAL BEST!",
            life: 1.6,
            rise: 0.3,
            decay: 0.015,
            font: "700 13px monospace",
            color: "#FBBF24",
          });
        }
        persistBest();
      }

      popups.push({
        x: px,
        y: py,
        text: `${combo > 1 ? `+${pts} x${combo}` : `+${pts}`}${labelSuffix}`,
        life: 1,
      });
      syncHud(nowMs);
    };

    const destroyAsteroid = (astIndex, palette) => {
      const ast = asteroids[astIndex];
      asteroids.splice(astIndex, 1);
      spawnExplosion(
        ast.x,
        ast.y,
        palette.rockExplosion,
        ast.isBoss ? 36 : 14,
        ast.isBoss ? 1.5 : 1
      );
      if (ast.isBoss) {
        spawnShockwave(ast.x, ast.y, 95, palette.bossStroke, 3);
      }

      const basePts = ast.isBoss
        ? 450
        : ast.size === "large"
        ? 30
        : ast.size === "medium"
        ? 45
        : 65;
      registerPoints(basePts, ast.x, ast.y, ast.isBoss ? " BOSS!" : "");

      if (ast.isBoss) {
        maybeSpawnPickup(ast.x - 16, ast.y, true);
        maybeSpawnPickup(ast.x + 16, ast.y, true);
      } else if (ast.size === "large") {
        asteroids.push(
          createAsteroid(width, height, "medium", ast.x, ast.y, levelConfig, false)
        );
        asteroids.push(
          createAsteroid(width, height, "medium", ast.x, ast.y, levelConfig, false)
        );
        maybeSpawnPickup(ast.x, ast.y, false);
      } else if (ast.size === "medium") {
        asteroids.push(
          createAsteroid(width, height, "small", ast.x, ast.y, levelConfig, false)
        );
        asteroids.push(
          createAsteroid(width, height, "small", ast.x, ast.y, levelConfig, false)
        );
        maybeSpawnPickup(ast.x, ast.y, false);
      } else {
        maybeSpawnPickup(ast.x, ast.y, false);
      }
    };

    const destroyDomTarget = (target, palette) => {
      target.alive = false;
      blastDomElement(target.el, modifiedElsRef.current);
      elementsBlasted += 1;
      const cx = target.rect.left + target.rect.width / 2;
      const cy = target.rect.top + target.rect.height / 2;
      spawnExplosion(cx, cy, palette.domExplosion, 16);
      spawnShockwave(cx, cy, 34, palette.bolt, 1.4);
      registerPoints(
        target.points,
        cx,
        cy,
        target.kind !== "DOM" ? ` ${target.kind}` : ""
      );
      if (Math.random() < 0.16) {
        maybeSpawnPickup(cx, cy, true);
      }
    };

    const triggerBlastAoE = (bx, by, radius, damage, palette) => {
      spawnShockwave(bx, by, radius, palette.blastBolt, 2.4);
      spawnExplosion(bx, by, [palette.blastBolt, palette.bolt, "#FFFFFF"], 14, 1.15);

      for (let a = asteroids.length - 1; a >= 0; a--) {
        const ast = asteroids[a];
        if (Math.hypot(ast.x - bx, ast.y - by) <= radius + ast.radius) {
          ast.hp -= damage;
          if (ast.hp <= 0) {
            destroyAsteroid(a, palette);
          }
        }
      }

      for (let e = enemies.length - 1; e >= 0; e--) {
        const drone = enemies[e];
        if (Math.hypot(drone.x - bx, drone.y - by) <= radius + drone.radius) {
          drone.hp -= damage;
          if (drone.hp <= 0) {
            enemies.splice(e, 1);
            spawnExplosion(drone.x, drone.y, [palette.enemyStroke, "#FFFFFF"], 18);
            registerPoints(120, drone.x, drone.y, " DRONE");
            maybeSpawnPickup(drone.x, drone.y, true);
          }
        }
      }

      for (let t = 0; t < domTargets.length; t++) {
        const target = domTargets[t];
        if (!target.alive) continue;
        const r = target.rect;
        const closestX = Math.max(r.left, Math.min(bx, r.right));
        const closestY = Math.max(r.top, Math.min(by, r.bottom));
        if (Math.hypot(bx - closestX, by - closestY) <= radius * 0.72) {
          destroyDomTarget(target, palette);
        }
      }
    };

    const fireWeapon = (aimAngle = null) => {
      if (pausedRef.current || gameOver) return;
      const nowMs = performance.now();
      if (activeSpecial && nowMs >= specialExpiresAt) {
        activeSpecial = null;
        specialExpiresAt = 0;
      }

      const tier = WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, weaponTier - 1))];
      const cooldown =
        activeSpecial === "rapid"
          ? Math.max(62, Math.round(tier.cooldownMs * 0.48))
          : tier.cooldownMs;
      if (nowMs - lastShotAt < cooldown) return;
      lastShotAt = nowMs;

      if (aimAngle !== null) {
        ship.angle = aimAngle;
      }
      const baseAngle = ship.angle;
      const palette = GAME_PALETTES[themeRef.current] || GAME_PALETTES.dark;
      const specialKind = activeSpecial || "normal";
      const bulletColor =
        specialKind === "rapid"
          ? palette.rapidBolt
          : specialKind === "pierce"
          ? palette.pierceBolt
          : specialKind === "homing"
          ? palette.homingBolt
          : specialKind === "blast"
          ? palette.blastBolt
          : palette.bolt;

      const speed =
        specialKind === "pierce"
          ? tier.speed * 1.35
          : specialKind === "homing"
          ? tier.speed * 0.88
          : tier.speed;

      const spawnSingleBolt = (angle, perpOffset = 0) => {
        if (bullets.length >= 140) bullets.shift();
        const perpX = -Math.sin(angle) * perpOffset;
        const perpY = Math.cos(angle) * perpOffset;
        bullets.push({
          x: ship.x + Math.cos(angle) * 18 + perpX,
          y: ship.y + Math.sin(angle) * 18 + perpY,
          vx: Math.cos(angle) * speed + ship.vx * 0.25,
          vy: Math.sin(angle) * speed + ship.vy * 0.25,
          speed,
          life: specialKind === "homing" ? 115 : specialKind === "pierce" ? 85 : 75,
          damage:
            specialKind === "blast"
              ? tier.damage * 1.35
              : specialKind === "homing"
              ? tier.damage * 1.15
              : tier.damage,
          kind: specialKind,
          color: bulletColor,
          piercing: specialKind === "pierce",
          homing: specialKind === "homing",
          explosive: specialKind === "blast",
          miniSplash: Boolean(tier.miniSplash),
          hitIds: specialKind === "pierce" ? new Set() : null,
        });
      };

      if (tier.parallelOffsets) {
        for (const offset of tier.parallelOffsets) {
          spawnSingleBolt(baseAngle, offset);
        }
      } else {
        for (const deltaAngle of tier.angles) {
          spawnSingleBolt(baseAngle + deltaAngle, 0);
        }
      }
    };

    const damageShip = (nowMs, palette) => {
      if (nowMs <= ship.invulnUntil || gameOver) return;
      if (hasShield) {
        hasShield = false;
        shake = 7;
        ship.invulnUntil = nowMs + 1200;
        spawnShockwave(ship.x, ship.y, 68, palette.shield, 2.8);
        spawnExplosion(ship.x, ship.y, [palette.shield, "#FFFFFF"], 16);
        popups.push({
          x: ship.x,
          y: ship.y - 22,
          text: "SHIELD BLOCKED!",
          life: 1.2,
          color: palette.shield,
        });
        syncHud(nowMs);
        return;
      }

      lives -= 1;
      combo = 1;
      shake = 11;
      spawnExplosion(ship.x, ship.y, palette.domExplosion, 24);
      ship.x = width / 2;
      ship.y = height / 2;
      ship.vx = 0;
      ship.vy = 0;
      ship.invulnUntil = nowMs + 1800;
      syncHud(nowMs);

      if (lives <= 0) {
        gameOver = true;
        persistBest();
        setModalMode("gameover");
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (levelPickerOpen) {
          setLevelPickerOpen(false);
        } else {
          persistBest();
          handleExit();
        }
        return;
      }
      if (pausedRef.current) return;
      if (typeof e.key !== "string") return;

      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        keysRef.current.left = true;
      } else if (k === "arrowright" || k === "d") {
        keysRef.current.right = true;
      } else if (k === "arrowup" || k === "w") {
        e.preventDefault();
        keysRef.current.up = true;
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        keysRef.current.down = true;
      } else if (e.code === "Space") {
        e.preventDefault();
        keysRef.current.fire = true;
        fireWeapon();
      }
    };

    const onKeyUp = (e) => {
      if (typeof e.key !== "string") return;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        keysRef.current.left = false;
      } else if (k === "arrowright" || k === "d") {
        keysRef.current.right = false;
      } else if (k === "arrowup" || k === "w") {
        keysRef.current.up = false;
      } else if (k === "arrowdown" || k === "s") {
        keysRef.current.down = false;
      } else if (e.code === "Space") {
        keysRef.current.fire = false;
      }
    };

    const onCanvasMouseDown = (e) => {
      if (pausedRef.current || gameOver) return;
      mouseRef.current = { firing: true, x: e.clientX, y: e.clientY };
      const angle = Math.atan2(e.clientY - ship.y, e.clientX - ship.x);
      fireWeapon(angle);
    };

    const onCanvasMouseMove = (e) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    };

    const stopMouseFire = () => {
      mouseRef.current.firing = false;
    };

    window.addEventListener("resize", onResizeFull);
    window.addEventListener("scroll", onScrollOrResizeScan, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mouseup", stopMouseFire);
    window.addEventListener("blur", stopMouseFire);
    canvas.addEventListener("mousedown", onCanvasMouseDown);
    canvas.addEventListener("mousemove", onCanvasMouseMove);

    let frameCount = 0;
    let rafId = 0;
    let thrusting = false;
    let reversing = false;
    let turnDir = 0;

    const tick = () => {
      const palette = GAME_PALETTES[themeRef.current] || GAME_PALETTES.dark;
      const now = performance.now();
      frameCount += 1;

      if (!pausedRef.current && !gameOver) {
        if (frameCount % 4 === 0) {
          refreshTargetRects(domTargets);
        }

        if (activeSpecial && now >= specialExpiresAt) {
          activeSpecial = null;
          specialExpiresAt = 0;
          syncHud(now);
        } else if (activeSpecial && now - lastHudSyncAt >= 900) {
          syncHud(now);
        }

        const left = keysRef.current.left || touchActionRef.current.left;
        const right = keysRef.current.right || touchActionRef.current.right;
        const up = keysRef.current.up || touchActionRef.current.up;
        const down = keysRef.current.down || touchActionRef.current.down;
        const firing =
          keysRef.current.fire ||
          touchActionRef.current.fire ||
          mouseRef.current.firing;

        turnDir = (right ? 1 : 0) - (left ? 1 : 0);
        thrusting = up;
        reversing = down;

        const shipAccel = levelConfig.shipAccel || 0.23;
        const shipReverseAccel = levelConfig.shipReverseAccel || 0.17;
        const shipMaxSpeed = levelConfig.shipMaxSpeed || 6.8;

        if (left) ship.angle -= 0.075;
        if (right) ship.angle += 0.075;
        if (up) {
          ship.vx += Math.cos(ship.angle) * shipAccel;
          ship.vy += Math.sin(ship.angle) * shipAccel;
          if (Math.random() < 0.75 && particles.length < 220) {
            particles.push({
              x: ship.x - Math.cos(ship.angle) * 14,
              y: ship.y - Math.sin(ship.angle) * 14,
              vx: -Math.cos(ship.angle) * 2.2 + (Math.random() - 0.5) * 1.1,
              vy: -Math.sin(ship.angle) * 2.2 + (Math.random() - 0.5) * 1.1,
              life: 0.7,
              decay: 0.06,
              size: 2,
              color: palette.thrusterOuter,
            });
          }
        }
        if (down) {
          ship.vx -= Math.cos(ship.angle) * shipReverseAccel;
          ship.vy -= Math.sin(ship.angle) * shipReverseAccel;
          if (Math.random() < 0.55 && particles.length < 220) {
            particles.push({
              x: ship.x + Math.cos(ship.angle) * 10,
              y: ship.y + Math.sin(ship.angle) * 10,
              vx: Math.cos(ship.angle) * 1.8 + (Math.random() - 0.5) * 1.0,
              vy: Math.sin(ship.angle) * 1.8 + (Math.random() - 0.5) * 1.0,
              life: 0.55,
              decay: 0.07,
              size: 1.6,
              color: palette.canopyStart,
            });
          }
        }

        if (mouseRef.current.firing) {
          const aim = Math.atan2(
            mouseRef.current.y - ship.y,
            mouseRef.current.x - ship.x
          );
          fireWeapon(aim);
        } else if (firing) {
          fireWeapon();
        }

        ship.vx *= 0.985;
        ship.vy *= 0.985;
        const speed = Math.hypot(ship.vx, ship.vy);
        if (speed > shipMaxSpeed) {
          ship.vx = (ship.vx / speed) * shipMaxSpeed;
          ship.vy = (ship.vy / speed) * shipMaxSpeed;
        }
        ship.x = (ship.x + ship.vx + width) % width;
        ship.y = (ship.y + ship.vy + height) % height;

        // Player bullets update & collisions
        for (let b = bullets.length - 1; b >= 0; b--) {
          const bullet = bullets[b];

          // Homing guidance toward nearest rock, drone, or DOM target
          if (bullet.homing) {
            let bestTx = null;
            let bestTy = null;
            let bestDist = 420;

            for (let a = 0; a < asteroids.length; a++) {
              const ast = asteroids[a];
              const d = Math.hypot(ast.x - bullet.x, ast.y - bullet.y);
              if (d < bestDist) {
                bestDist = d;
                bestTx = ast.x;
                bestTy = ast.y;
              }
            }
            for (let e = 0; e < enemies.length; e++) {
              const drone = enemies[e];
              const d = Math.hypot(drone.x - bullet.x, drone.y - bullet.y);
              if (d < bestDist) {
                bestDist = d;
                bestTx = drone.x;
                bestTy = drone.y;
              }
            }
            if (bestTx === null) {
              for (let t = 0; t < domTargets.length; t++) {
                const target = domTargets[t];
                if (!target.alive) continue;
                const cx = target.rect.left + target.rect.width / 2;
                const cy = target.rect.top + target.rect.height / 2;
                const d = Math.hypot(cx - bullet.x, cy - bullet.y);
                if (d < bestDist) {
                  bestDist = d;
                  bestTx = cx;
                  bestTy = cy;
                }
              }
            }

            if (bestTx !== null) {
              const desired = Math.atan2(bestTy - bullet.y, bestTx - bullet.x);
              const current = Math.atan2(bullet.vy, bullet.vx);
              let diff = desired - current;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const nextAngle = current + Math.max(-0.12, Math.min(0.12, diff));
              const sp = bullet.speed || Math.hypot(bullet.vx, bullet.vy);
              bullet.vx = Math.cos(nextAngle) * sp;
              bullet.vy = Math.sin(nextAngle) * sp;
            }
          }

          bullet.x += bullet.vx;
          bullet.y += bullet.vy;
          bullet.life -= 1;

          if (
            bullet.life <= 0 ||
            bullet.x < -30 ||
            bullet.x > width + 30 ||
            bullet.y < -30 ||
            bullet.y > height + 30
          ) {
            bullets.splice(b, 1);
            continue;
          }

          let consumed = false;

          // Asteroid collisions
          for (let a = asteroids.length - 1; a >= 0; a--) {
            const ast = asteroids[a];
            if (bullet.hitIds && bullet.hitIds.has(ast.id)) continue;
            if (Math.hypot(bullet.x - ast.x, bullet.y - ast.y) < ast.radius + 3) {
              if (bullet.hitIds) bullet.hitIds.add(ast.id);

              if (bullet.explosive) {
                triggerBlastAoE(bullet.x, bullet.y, 78, bullet.damage, palette);
                consumed = true;
                break;
              }

              ast.hp -= bullet.damage;
              if (ast.hp <= 0) {
                destroyAsteroid(a, palette);
              } else {
                spawnExplosion(bullet.x, bullet.y, palette.rockExplosion, 5, 0.7);
              }

              if (bullet.miniSplash) {
                spawnShockwave(bullet.x, bullet.y, 26, bullet.color, 1.3);
              }

              if (!bullet.piercing) {
                consumed = true;
                break;
              }
            }
          }

          if (consumed) {
            bullets.splice(b, 1);
            continue;
          }

          // Enemy drone collisions
          for (let e = enemies.length - 1; e >= 0; e--) {
            const drone = enemies[e];
            if (bullet.hitIds && bullet.hitIds.has(drone.id)) continue;
            if (Math.hypot(bullet.x - drone.x, bullet.y - drone.y) < drone.radius + 4) {
              if (bullet.hitIds) bullet.hitIds.add(drone.id);

              if (bullet.explosive) {
                triggerBlastAoE(bullet.x, bullet.y, 78, bullet.damage, palette);
                consumed = true;
                break;
              }

              drone.hp -= bullet.damage;
              if (drone.hp <= 0) {
                enemies.splice(e, 1);
                spawnExplosion(drone.x, drone.y, [palette.enemyStroke, "#FFFFFF"], 20);
                spawnShockwave(drone.x, drone.y, 44, palette.enemyStroke, 1.8);
                registerPoints(120, drone.x, drone.y, " DRONE");
                maybeSpawnPickup(drone.x, drone.y, true);
              } else {
                spawnExplosion(bullet.x, bullet.y, [palette.enemyStroke], 6, 0.7);
              }

              if (!bullet.piercing) {
                consumed = true;
                break;
              }
            }
          }

          if (consumed) {
            bullets.splice(b, 1);
            continue;
          }

          // Shootable DOM element collisions (navbar, form fields, buttons, text, etc.)
          for (let t = 0; t < domTargets.length; t++) {
            const target = domTargets[t];
            if (!target.alive) continue;
            if (bullet.hitIds && bullet.hitIds.has(target.el)) continue;
            const r = target.rect;
            if (
              bullet.x >= r.left &&
              bullet.x <= r.right &&
              bullet.y >= r.top &&
              bullet.y <= r.bottom
            ) {
              if (bullet.hitIds) bullet.hitIds.add(target.el);
              if (bullet.explosive) {
                triggerBlastAoE(bullet.x, bullet.y, 78, bullet.damage, palette);
                consumed = true;
                break;
              }
              destroyDomTarget(target, palette);
              if (!bullet.piercing) {
                consumed = true;
                break;
              }
            }
          }

          if (consumed) {
            bullets.splice(b, 1);
          }
        }

        // Update asteroids & ship collision
        for (let a = 0; a < asteroids.length; a++) {
          const ast = asteroids[a];
          ast.x += ast.vx;
          ast.y += ast.vy;
          ast.angle += ast.spin;

          if (ast.x < -ast.radius - 12) ast.x = width + ast.radius;
          if (ast.x > width + ast.radius + 12) ast.x = -ast.radius;
          if (ast.y < -ast.radius - 12) ast.y = height + ast.radius;
          if (ast.y > height + ast.radius + 12) ast.y = -ast.radius;

          if (Math.hypot(ship.x - ast.x, ship.y - ast.y) < ship.radius + ast.radius - 4) {
            damageShip(now, palette);
            if (gameOver) break;
          }
        }

        // Update enemy hunter drones & firing
        for (let e = enemies.length - 1; e >= 0; e--) {
          const drone = enemies[e];
          drone.x += drone.vx;
          drone.y += drone.vy + Math.sin(now * 0.004 + drone.phase) * 0.7;

          if (drone.x < -28) drone.x = width + 24;
          if (drone.x > width + 28) drone.x = -24;
          if (drone.y < 76) drone.vy = Math.abs(drone.vy) + 0.05;
          if (drone.y > height - 80) drone.vy = -Math.abs(drone.vy) - 0.05;

          if (now >= drone.nextFireAt && enemyBullets.length < 24) {
            drone.nextFireAt =
              now + levelConfig.enemyFireIntervalMs * (0.75 + Math.random() * 0.5);
            const aim = Math.atan2(ship.y - drone.y, ship.x - drone.x);
            const shotSpeed = 3.5 + Math.min(2.4, levelConfig.level * 0.024);
            enemyBullets.push({
              x: drone.x,
              y: drone.y,
              vx: Math.cos(aim) * shotSpeed,
              vy: Math.sin(aim) * shotSpeed,
              life: 140,
              fromEnemy: true,
            });
          }

          if (Math.hypot(ship.x - drone.x, ship.y - drone.y) < ship.radius + drone.radius) {
            damageShip(now, palette);
            if (gameOver) break;
          }
        }

        // Update enemy projectiles
        for (let eb = enemyBullets.length - 1; eb >= 0; eb--) {
          const shot = enemyBullets[eb];
          shot.x += shot.vx;
          shot.y += shot.vy;
          shot.life -= 1;
          if (
            shot.life <= 0 ||
            shot.x < -20 ||
            shot.x > width + 20 ||
            shot.y < -20 ||
            shot.y > height + 20
          ) {
            enemyBullets.splice(eb, 1);
            continue;
          }
          if (Math.hypot(ship.x - shot.x, ship.y - shot.y) < ship.radius + 4) {
            enemyBullets.splice(eb, 1);
            damageShip(now, palette);
            if (gameOver) break;
          }
        }

        // Update pickups & magnetic collection
        for (let p = pickups.length - 1; p >= 0; p--) {
          const pk = pickups[p];
          if (now >= pk.expiresAt) {
            pickups.splice(p, 1);
            continue;
          }
          pk.x += pk.vx;
          pk.y += pk.vy;
          pk.vx *= 0.99;
          pk.vy *= 0.99;

          const dist = Math.hypot(ship.x - pk.x, ship.y - pk.y);
          if (dist < 105 && dist > 1) {
            pk.x += ((ship.x - pk.x) / dist) * 3.4;
            pk.y += ((ship.y - pk.y) / dist) * 3.4;
          }

          if (dist < ship.radius + 14) {
            const meta = PICKUP_TYPES[pk.type];
            pickups.splice(p, 1);
            spawnShockwave(pk.x, pk.y, 34, meta?.color || palette.bolt, 2);

            let banner = meta?.badge || "UPGRADE";
            if (pk.type === "power") {
              if (weaponTier < WEAPON_TIERS.length) {
                weaponTier += 1;
                banner = `WEAPON TIER ${weaponTier}!`;
              } else {
                activeSpecial = "rapid";
                specialExpiresAt = now + SPECIAL_WEAPONS.rapid.durationMs;
                registerPoints(350, pk.x, pk.y, " MAX TIER");
                banner = "MAX TIER OVERDRIVE!";
              }
            } else if (pk.type === "shield") {
              hasShield = true;
              banner = "SHIELD ONLINE!";
            } else if (pk.type === "life") {
              if (lives < MAX_LIVES) {
                lives += 1;
                banner = "+1 HEART!";
              } else {
                registerPoints(350, pk.x, pk.y, " FULL HP");
                banner = "+350 BONUS!";
              }
            } else if (SPECIAL_WEAPONS[pk.type]) {
              activeSpecial = pk.type;
              specialExpiresAt = now + SPECIAL_WEAPONS[pk.type].durationMs;
              banner = `${SPECIAL_WEAPONS[pk.type].label.toUpperCase()}!`;
            }

            popups.push({
              x: pk.x,
              y: pk.y - 10,
              text: banner,
              life: 1.35,
              color: meta?.color || palette.bolt,
              font: "700 11px monospace",
            });
            syncHud(now);
          }
        }

        // Level progression (Level 1 to Level 100)
        if (asteroids.length === 0 && enemies.length === 0 && !gameOver) {
          const clearBonus = Math.round(100 * levelConfig.scoreMult);
          score += clearBonus;
          if (score > highScore) {
            highScore = score;
            isNewHighScore = true;
          }

          if (level >= MAX_LEVEL) {
            victory = true;
            gameOver = true;
            score += 5000;
            if (score > highScore) {
              highScore = score;
              isNewHighScore = true;
            }
            persistBest();
            syncHud(now);
            setModalMode("gameover");
          } else {
            level += 1;
            persistBest();
            spawnLevel(level, now, true);
            syncHud(now);
          }
        }
      }

      // Draw frame
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= 0.86;
      } else {
        shake = 0;
      }

      // Pickups
      for (let p = 0; p < pickups.length; p++) {
        drawPickup(ctx, pickups[p], now);
      }

      // Asteroids
      for (let a = 0; a < asteroids.length; a++) {
        drawAsteroid(ctx, asteroids[a], palette, now);
      }

      // Enemy Drones
      for (let e = 0; e < enemies.length; e++) {
        drawEnemyDrone(ctx, enemies[e], palette, now);
      }

      // Bullets (player + enemy)
      for (let b = 0; b < bullets.length; b++) {
        drawBullet(ctx, bullets[b], palette);
      }
      for (let eb = 0; eb < enemyBullets.length; eb++) {
        drawBullet(ctx, enemyBullets[eb], palette);
      }

      // Actual Starfighter Spaceship
      const invulnBlink =
        now < ship.invulnUntil && Math.floor(now / 90) % 2 === 0;
      if (!gameOver && !invulnBlink) {
        drawSpaceship(ctx, ship, palette, {
          now,
          thrusting,
          reversing,
          turnDir,
          weaponTier,
          activeSpecial,
          hasShield,
          lastShotAt,
        });
      }

      // Shockwaves, particles & floating popups
      drawEffects(ctx, particles, shockwaves, popups, palette);

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResizeFull);
      window.removeEventListener("scroll", onScrollOrResizeScan);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mouseup", stopMouseFire);
      window.removeEventListener("blur", stopMouseFire);
      canvas.removeEventListener("mousedown", onCanvasMouseDown);
      canvas.removeEventListener("mousemove", onCanvasMouseMove);
      restoreDomElements();
    };
  }, [active, runId, startLevel, handleExit, restoreDomElements]);

  if (!active) return null;

  return (
    <div data-asteroids-ui="true" className="fixed inset-0 z-[55]">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair block"
        aria-label="Page Asteroids game canvas"
      />

      <GameHud
        hud={hud}
        isDesktop={desktopMode}
        levelPickerOpen={levelPickerOpen}
        onToggleLevelPicker={() => setLevelPickerOpen((v) => !v)}
        onSelectStartLevel={handleSelectStartLevel}
        onOpenLeaderboard={() => {
          setLevelPickerOpen(false);
          setModalMode("view");
        }}
        onExit={handleExit}
      />

      {/* Touch controls for mobile */}
      <div className="sm:hidden fixed bottom-12 inset-x-3 z-[60] flex items-end justify-between pointer-events-none">
        <div className="flex flex-col items-center gap-1 pointer-events-auto">
          <button
            type="button"
            aria-label="Thrust forward"
            onTouchStart={(e) => {
              e.preventDefault();
              touchActionRef.current.up = true;
            }}
            onTouchEnd={() => {
              touchActionRef.current.up = false;
            }}
            onTouchCancel={() => {
              touchActionRef.current.up = false;
            }}
            className="w-10 h-10 rounded-full header-surface border border-border-strong text-textI font-mono text-xs flex items-center justify-center active:scale-95"
          >
            ▲
          </button>
          <div className="flex items-center gap-1">
            {[
              { key: "left", label: "◀", aria: "Turn left" },
              { key: "down", label: "▼", aria: "Reverse" },
              { key: "right", label: "▶", aria: "Turn right" },
            ].map((btn) => (
              <button
                key={btn.key}
                type="button"
                aria-label={btn.aria}
                onTouchStart={(e) => {
                  e.preventDefault();
                  touchActionRef.current[btn.key] = true;
                }}
                onTouchEnd={() => {
                  touchActionRef.current[btn.key] = false;
                }}
                onTouchCancel={() => {
                  touchActionRef.current[btn.key] = false;
                }}
                className="w-10 h-10 rounded-full header-surface border border-border-strong text-textI font-mono text-xs flex items-center justify-center active:scale-95"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onTouchStart={(e) => {
            e.preventDefault();
            touchActionRef.current.fire = true;
          }}
          onTouchEnd={() => {
            touchActionRef.current.fire = false;
          }}
          onTouchCancel={() => {
            touchActionRef.current.fire = false;
          }}
          className="btn-primary pointer-events-auto self-end px-4 h-11 rounded-full font-mono text-xs font-semibold active:scale-95"
        >
          FIRE
        </button>
      </div>

      <LeaderboardModal
        open={Boolean(modalMode)}
        mode={modalMode || "view"}
        score={hud.score}
        wave={hud.level}
        elementsBlasted={hud.elementsBlasted}
        highScore={hud.highScore}
        isNewHighScore={hud.isNewHighScore}
        victory={hud.victory}
        defaultPlayerName={savedName}
        onPlayerNameSaved={(name) => setSavedName(name)}
        onPlayAgain={handlePlayAgain}
        onClose={() => {
          if (modalMode === "gameover") {
            handleExit({ fromGameOver: true });
          } else {
            setModalMode(null);
          }
        }}
      />
    </div>
  );
}
