"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { TrophyIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useTheme } from "../context/ThemeContext";
import LeaderboardModal from "./LeaderboardModal";

const GAME_PALETTES = {
  dark: {
    ship: "#EDEDED",
    thrust: "#F59E0B",
    bolt: "#34D399",
    asteroid: "#A1A1AA",
    domExplosion: ["#EDEDED", "#F59E0B", "#34D399"],
    rockExplosion: ["#EDEDED", "#A1A1AA", "#FCD34D"],
  },
  light: {
    ship: "#18181B",
    thrust: "#EA580C",
    bolt: "#059669",
    asteroid: "#52525B",
    domExplosion: ["#18181B", "#EA580C", "#059669"],
    rockExplosion: ["#18181B", "#52525B", "#D97706"],
  },
  tecno: {
    ship: "#00F0FF",
    thrust: "#FF2A85",
    bolt: "#CCFF00",
    asteroid: "#00F0FF",
    domExplosion: ["#00F0FF", "#CCFF00", "#FF2A85"],
    rockExplosion: ["#00F0FF", "#FF2A85", "#CCFF00"],
  },
};

function createAsteroid(width, height, size = "large", x = null, y = null, wave = 1) {
  const radius = size === "large" ? 30 : size === "medium" ? 18 : 10;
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

  const speedBase = (size === "large" ? 1.15 : size === "medium" ? 1.75 : 2.35) + (wave - 1) * 0.16;
  const dir = Math.random() * Math.PI * 2;
  const vertices = 8 + Math.floor(Math.random() * 4);
  const offsets = Array.from({ length: vertices }, () => 0.72 + Math.random() * 0.48);

  return {
    x: ax,
    y: ay,
    vx: Math.cos(dir) * speedBase,
    vy: Math.sin(dir) * speedBase,
    radius,
    size,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
    offsets,
  };
}

export default function PageAsteroidsGame({ active, onClose }) {
  const { theme } = useTheme();
  const pathname = usePathname();
  const themeRef = useRef(theme);
  const canvasRef = useRef(null);
  const modifiedElsRef = useRef(new Map());
  const keysRef = useRef({ left: false, right: false, up: false, fire: false });
  const touchActionRef = useRef({ left: false, right: false, up: false, fire: false });
  const pausedRef = useRef(false);

  const [hud, setHud] = useState({
    score: 0,
    wave: 1,
    lives: 3,
    combo: 1,
    elementsBlasted: 0,
  });
  const [modalMode, setModalMode] = useState(null); // null | "view" | "gameover"
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  const restoreDomElements = useCallback(() => {
    modifiedElsRef.current.forEach((orig, el) => {
      if (!el || !el.style) return;
      el.style.opacity = orig.opacity;
      el.style.transform = orig.transform;
      el.style.transition = orig.transition;
      el.style.pointerEvents = orig.pointerEvents;
    });
    modifiedElsRef.current.clear();
  }, []);

  const handleExit = useCallback(() => {
    restoreDomElements();
    setModalMode(null);
    onClose();
  }, [onClose, restoreDomElements]);

  // Restore DOM if route changes while playing
  const initialPathRef = useRef(pathname);
  useEffect(() => {
    if (!active) {
      initialPathRef.current = pathname;
      return;
    }
    if (pathname !== initialPathRef.current) {
      handleExit();
    }
  }, [active, pathname, handleExit]);

  // Pause simulation while modal is open
  useEffect(() => {
    pausedRef.current = Boolean(modalMode);
  }, [modalMode]);

  const handlePlayAgain = useCallback(() => {
    restoreDomElements();
    setModalMode(null);
    setHud({ score: 0, wave: 1, lives: 3, combo: 1, elementsBlasted: 0 });
    setRunId((n) => n + 1);
  }, [restoreDomElements]);

  useEffect(() => {
    if (!active) {
      restoreDomElements();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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

    // Scan visible DOM elements inside <main> as destructible targets
    const scanDomTargets = () => {
      const main = document.querySelector("main");
      if (!main) return [];
      const nodes = main.querySelectorAll(
        "h1, h2, h3, p, li, a, button, .tech-chip, .logo-tile"
      );
      const targets = [];
      const seen = new Set();

      nodes.forEach((el) => {
        // Avoid nested targets if a child is already targeted or container is large
        const rect = el.getBoundingClientRect();
        if (
          rect.width < 10 ||
          rect.height < 10 ||
          rect.width > width * 0.9 ||
          rect.height > 260 ||
          rect.bottom < 56 ||
          rect.top > height
        ) {
          return;
        }
        // Skip elements that wrap multiple children of the same list
        if (el.tagName === "LI" && el.querySelector("h2, p")) return;
        if (seen.has(el)) return;
        seen.add(el);
        targets.push({ el, alive: true });
      });

      return targets;
    };

    const domTargets = scanDomTargets();

    const ship = {
      x: width / 2,
      y: height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 11,
      invulnUntil: performance.now() + 1400,
    };

    let wave = 1;
    let score = 0;
    let lives = 3;
    let combo = 1;
    let lastHitAt = 0;
    let elementsBlasted = 0;
    let lastShotAt = 0;
    let shake = 0;
    let gameOver = false;

    const bullets = [];
    const particles = [];
    const popups = [];
    let asteroids = Array.from({ length: 5 }, () =>
      createAsteroid(width, height, "large", null, null, 1)
    );

    const syncHud = () => {
      setHud({ score, wave, lives, combo, elementsBlasted });
    };
    syncHud();

    const spawnExplosion = (ex, ey, colors, count = 14) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.2 + Math.random() * 3.8;
        particles.push({
          x: ex,
          y: ey,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          decay: 0.02 + Math.random() * 0.025,
          size: 1.5 + Math.random() * 2.2,
          color: colors[i % colors.length],
        });
      }
    };

    const registerHitPoints = (basePoints, px, py) => {
      const now = performance.now();
      if (now - lastHitAt < 1800) {
        combo = Math.min(5, combo + 1);
      } else {
        combo = 1;
      }
      lastHitAt = now;
      const pts = basePoints * combo;
      score += pts;
      popups.push({
        x: px,
        y: py,
        text: combo > 1 ? `+${pts} x${combo}` : `+${pts}`,
        life: 1,
      });
      syncHud();
    };

    const fireBolt = (aimAngle = null) => {
      if (pausedRef.current || gameOver) return;
      const now = performance.now();
      if (now - lastShotAt < 150) return;
      lastShotAt = now;

      const angle = aimAngle !== null ? aimAngle : ship.angle;
      if (aimAngle !== null) {
        ship.angle = aimAngle;
      }
      bullets.push({
        x: ship.x + Math.cos(angle) * 14,
        y: ship.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 8.5 + ship.vx * 0.35,
        vy: Math.sin(angle) * 8.5 + ship.vy * 0.35,
        life: 75,
      });
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleExit();
        return;
      }
      if (pausedRef.current) return;

      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        keysRef.current.left = true;
      } else if (k === "arrowright" || k === "d") {
        keysRef.current.right = true;
      } else if (k === "arrowup" || k === "w") {
        e.preventDefault();
        keysRef.current.up = true;
      } else if (e.code === "Space") {
        e.preventDefault();
        keysRef.current.fire = true;
        fireBolt();
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        keysRef.current.left = false;
      } else if (k === "arrowright" || k === "d") {
        keysRef.current.right = false;
      } else if (k === "arrowup" || k === "w") {
        keysRef.current.up = false;
      } else if (e.code === "Space") {
        keysRef.current.fire = false;
      }
    };

    const onCanvasMouseDown = (e) => {
      if (pausedRef.current || gameOver) return;
      const angle = Math.atan2(e.clientY - ship.y, e.clientX - ship.x);
      fireBolt(angle);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousedown", onCanvasMouseDown);

    let rafId = 0;
    const tick = () => {
      const palette = GAME_PALETTES[themeRef.current] || GAME_PALETTES.dark;
      const now = performance.now();

      if (!pausedRef.current && !gameOver) {
        const left = keysRef.current.left || touchActionRef.current.left;
        const right = keysRef.current.right || touchActionRef.current.right;
        const up = keysRef.current.up || touchActionRef.current.up;
        const firing = keysRef.current.fire || touchActionRef.current.fire;

        if (left) ship.angle -= 0.075;
        if (right) ship.angle += 0.075;
        if (up) {
          ship.vx += Math.cos(ship.angle) * 0.22;
          ship.vy += Math.sin(ship.angle) * 0.22;
          if (Math.random() < 0.7) {
            particles.push({
              x: ship.x - Math.cos(ship.angle) * 11,
              y: ship.y - Math.sin(ship.angle) * 11,
              vx: -Math.cos(ship.angle) * 2 + (Math.random() - 0.5) * 1.1,
              vy: -Math.sin(ship.angle) * 2 + (Math.random() - 0.5) * 1.1,
              life: 0.7,
              decay: 0.06,
              size: 2,
              color: palette.thrust,
            });
          }
        }
        if (firing) fireBolt();

        ship.vx *= 0.985;
        ship.vy *= 0.985;
        const speed = Math.hypot(ship.vx, ship.vy);
        if (speed > 6.5) {
          ship.vx = (ship.vx / speed) * 6.5;
          ship.vy = (ship.vy / speed) * 6.5;
        }
        ship.x = (ship.x + ship.vx + width) % width;
        ship.y = (ship.y + ship.vy + height) % height;

        // Update bullets and test collisions
        for (let b = bullets.length - 1; b >= 0; b--) {
          const bullet = bullets[b];
          bullet.x += bullet.vx;
          bullet.y += bullet.vy;
          bullet.life -= 1;

          if (
            bullet.life <= 0 ||
            bullet.x < -20 ||
            bullet.x > width + 20 ||
            bullet.y < -20 ||
            bullet.y > height + 20
          ) {
            bullets.splice(b, 1);
            continue;
          }

          let hit = false;

          // Asteroid collision
          for (let a = asteroids.length - 1; a >= 0; a--) {
            const ast = asteroids[a];
            if (Math.hypot(bullet.x - ast.x, bullet.y - ast.y) < ast.radius) {
              hit = true;
              asteroids.splice(a, 1);
              spawnExplosion(ast.x, ast.y, palette.rockExplosion, 14);
              const pts = ast.size === "large" ? 25 : ast.size === "medium" ? 40 : 60;
              registerHitPoints(pts, ast.x, ast.y);

              if (ast.size === "large") {
                asteroids.push(createAsteroid(width, height, "medium", ast.x, ast.y, wave));
                asteroids.push(createAsteroid(width, height, "medium", ast.x, ast.y, wave));
              } else if (ast.size === "medium") {
                asteroids.push(createAsteroid(width, height, "small", ast.x, ast.y, wave));
                asteroids.push(createAsteroid(width, height, "small", ast.x, ast.y, wave));
              }
              break;
            }
          }

          if (hit) {
            bullets.splice(b, 1);
            continue;
          }

          // Live DOM element collision
          for (let t = 0; t < domTargets.length; t++) {
            const target = domTargets[t];
            if (!target.alive) continue;
            const r = target.el.getBoundingClientRect();
            if (
              bullet.x >= r.left &&
              bullet.x <= r.right &&
              bullet.y >= r.top &&
              bullet.y <= r.bottom
            ) {
              target.alive = false;
              hit = true;
              if (!modifiedElsRef.current.has(target.el)) {
                modifiedElsRef.current.set(target.el, {
                  opacity: target.el.style.opacity,
                  transform: target.el.style.transform,
                  transition: target.el.style.transition,
                  pointerEvents: target.el.style.pointerEvents,
                });
              }
              target.el.style.transition = "opacity 0.14s ease, transform 0.14s ease";
              target.el.style.opacity = "0";
              target.el.style.transform = "scale(0.86)";
              target.el.style.pointerEvents = "none";

              elementsBlasted += 1;
              const cx = r.left + r.width / 2;
              const cy = r.top + r.height / 2;
              spawnExplosion(cx, cy, palette.domExplosion, 16);
              registerHitPoints(50, cx, cy);
              break;
            }
          }

          if (hit) {
            bullets.splice(b, 1);
          }
        }

        // Update asteroids & ship collision
        for (let a = 0; a < asteroids.length; a++) {
          const ast = asteroids[a];
          ast.x += ast.vx;
          ast.y += ast.vy;
          ast.angle += ast.spin;

          if (ast.x < -ast.radius - 10) ast.x = width + ast.radius;
          if (ast.x > width + ast.radius + 10) ast.x = -ast.radius;
          if (ast.y < -ast.radius - 10) ast.y = height + ast.radius;
          if (ast.y > height + ast.radius + 10) ast.y = -ast.radius;

          if (
            now > ship.invulnUntil &&
            Math.hypot(ship.x - ast.x, ship.y - ast.y) < ship.radius + ast.radius - 4
          ) {
            lives -= 1;
            combo = 1;
            shake = 10;
            spawnExplosion(ship.x, ship.y, palette.domExplosion, 22);
            ship.x = width / 2;
            ship.y = height / 2;
            ship.vx = 0;
            ship.vy = 0;
            ship.invulnUntil = now + 1800;
            syncHud();

            if (lives <= 0) {
              gameOver = true;
              setModalMode("gameover");
            }
          }
        }

        // Next wave when all asteroids cleared
        if (asteroids.length === 0 && !gameOver) {
          wave += 1;
          const count = Math.min(12, 4 + wave);
          asteroids = Array.from({ length: count }, () =>
            createAsteroid(width, height, "large", null, null, wave)
          );
          popups.push({
            x: width / 2,
            y: height / 3,
            text: `WAVE ${wave}`,
            life: 1.4,
          });
          syncHud();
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

      // Asteroids
      ctx.strokeStyle = palette.asteroid;
      ctx.lineWidth = 1.6;
      for (let a = 0; a < asteroids.length; a++) {
        const ast = asteroids[a];
        ctx.beginPath();
        for (let v = 0; v < ast.offsets.length; v++) {
          const theta = ast.angle + (Math.PI * 2 * v) / ast.offsets.length;
          const rad = ast.radius * ast.offsets[v];
          const px = ast.x + Math.cos(theta) * rad;
          const py = ast.y + Math.sin(theta) * rad;
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Bullets
      ctx.fillStyle = palette.bolt;
      for (let b = 0; b < bullets.length; b++) {
        const bullet = bullets[b];
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ship
      const invulnBlink =
        now < ship.invulnUntil && Math.floor(now / 90) % 2 === 0;
      if (!gameOver && !invulnBlink) {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.strokeStyle = palette.ship;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -8);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let p = particles.length - 1; p >= 0; p--) {
        const pt = particles[p];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.life -= pt.decay;
        if (pt.life <= 0) {
          particles.splice(p, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Score popups
      ctx.font = "600 11px monospace";
      ctx.textAlign = "center";
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y -= 0.7;
        pop.life -= 0.022;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life);
        ctx.fillStyle = palette.bolt;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousedown", onCanvasMouseDown);
      restoreDomElements();
    };
  }, [active, runId, handleExit, restoreDomElements]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[55]">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair block"
        aria-label="Page Asteroids game canvas"
      />

      {/* Compact Top HUD */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] header-surface border border-border-strong rounded-full px-3.5 py-1.5 shadow-xl flex items-center gap-3 text-[11px] font-mono tecno-surface whitespace-nowrap"
      >
        <span className="text-textI font-semibold tabular-nums">
          {hud.score.toLocaleString()} pts
        </span>
        <span className="text-textIII">·</span>
        <span className="text-textII">W{hud.wave}</span>
        <span className="text-textIII">·</span>
        <span className="text-status">
          {"♥".repeat(Math.max(0, hud.lives))}
          {hud.lives === 0 ? "0" : ""}
        </span>
        {hud.combo > 1 && (
          <>
            <span className="text-textIII">·</span>
            <span className="text-accent font-semibold">x{hud.combo}</span>
          </>
        )}

        <span className="h-3 w-px bg-border" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setModalMode("view")}
          title="Leaderboard"
          aria-label="Open Leaderboard"
          className="inline-flex items-center gap-1 text-textII hover:text-textI transition-colors cursor-pointer"
        >
          <TrophyIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ranks</span>
        </button>

        <button
          type="button"
          onClick={handleExit}
          title="Exit (Esc)"
          aria-label="Exit game"
          className="inline-flex items-center gap-1 text-textII hover:text-textI transition-colors cursor-pointer"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Esc</span>
        </button>
      </motion.div>

      {/* Controls hint */}
      <div className="hidden sm:flex fixed bottom-16 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-3 py-1 rounded-full header-surface border border-border text-[11px] font-mono text-textIII">
        WASD / Arrows to fly · Space or Click to shoot · Esc to exit
      </div>

      {/* Touch controls for mobile */}
      <div className="sm:hidden fixed bottom-16 inset-x-4 z-[60] flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {[
            { key: "left", label: "◀" },
            { key: "up", label: "▲" },
            { key: "right", label: "▶" },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onTouchStart={(e) => {
                e.preventDefault();
                touchActionRef.current[btn.key] = true;
              }}
              onTouchEnd={() => {
                touchActionRef.current[btn.key] = false;
              }}
              className="w-10 h-10 rounded-full header-surface border border-border-strong text-textI font-mono text-xs flex items-center justify-center active:scale-95"
            >
              {btn.label}
            </button>
          ))}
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
          className="btn-primary pointer-events-auto px-4 h-10 rounded-full font-mono text-xs font-semibold active:scale-95"
        >
          FIRE
        </button>
      </div>

      <LeaderboardModal
        open={Boolean(modalMode)}
        mode={modalMode || "view"}
        score={hud.score}
        wave={hud.wave}
        elementsBlasted={hud.elementsBlasted}
        onPlayAgain={handlePlayAgain}
        onClose={() => {
          if (modalMode === "gameover") {
            handleExit();
          } else {
            setModalMode(null);
          }
        }}
      />
    </div>
  );
}
