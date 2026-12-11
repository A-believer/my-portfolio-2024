"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SparklesIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useTheme } from "../context/ThemeContext";

const PALETTES = {
  dark: {
    colors: ["#FCD34D", "#F59E0B", "#FEF3C7"],
    line: "252, 211, 77",
    beacon: "#FDE68A",
  },
  light: {
    colors: ["#D97706", "#059669", "#EA580C"],
    line: "217, 119, 6",
    beacon: "#B45309",
  },
  tecno: {
    colors: ["#00F0FF", "#CCFF00", "#FF2A85"],
    line: "0, 240, 255",
    beacon: "#00F0FF",
  },
};

function isInteractiveTarget(target) {
  if (!target || typeof target.closest !== "function") return false;
  return Boolean(
    target.closest("a, button, input, textarea, select, label, [role='button'], [role='menuitemradio']")
  );
}

export default function FireflyField({ active, onClose }) {
  const { theme } = useTheme();
  const canvasRef = useRef(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!active) return;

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

    const count = Math.max(46, Math.min(68, Math.floor((width * height) / 22000)));
    const fireflies = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      radius: 1.4 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03,
      colorIndex: idx % 3,
      angle: Math.random() * Math.PI * 2,
    }));

    const sparks = [];
    const beacons = [];
    const pointer = { x: -9999, y: -9999, active: false, downAt: 0, downX: 0, downY: 0, beaconDropped: false };

    const spawnBurst = (bx, by, n = 10) => {
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const sp = 1.2 + Math.random() * 2.4;
        sparks.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          decay: 0.02 + Math.random() * 0.02,
          colorIndex: i % 3,
          size: 1.5 + Math.random() * 1.5,
        });
      }
    };

    const addBeacon = (bx, by) => {
      if (beacons.length >= 5) beacons.shift();
      beacons.push({ x: bx, y: by, createdAt: performance.now(), pulse: 0 });
      spawnBurst(bx, by, 14);
    };

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e) => {
      if (e.button !== 0 || isInteractiveTarget(e.target)) return;
      pointer.downAt = performance.now();
      pointer.downX = e.clientX;
      pointer.downY = e.clientY;
      pointer.beaconDropped = false;
    };

    const onPointerUp = (e) => {
      if (!pointer.downAt) return;
      const elapsed = performance.now() - pointer.downAt;
      if (!pointer.beaconDropped && elapsed < 350 && !isInteractiveTarget(e.target)) {
        spawnBurst(e.clientX, e.clientY, 10);
      }
      pointer.downAt = 0;
      pointer.beaconDropped = false;
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    let rafId = 0;
    const render = () => {
      const now = performance.now();
      const palette = PALETTES[themeRef.current] || PALETTES.dark;

      // Check hold-to-drop beacon
      if (
        pointer.downAt &&
        !pointer.beaconDropped &&
        now - pointer.downAt >= 350
      ) {
        const dist = Math.hypot(pointer.x - pointer.downX, pointer.y - pointer.downY);
        if (dist < 48) {
          addBeacon(pointer.x, pointer.y);
          pointer.beaconDropped = true;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Update fireflies
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        f.phase += f.speed;
        f.angle += (Math.random() - 0.5) * 0.22;
        f.vx += Math.cos(f.angle) * 0.03;
        f.vy += Math.sin(f.angle) * 0.03;

        // Swirl gently toward cursor
        if (pointer.active) {
          const dx = pointer.x - f.x;
          const dy = pointer.y - f.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 170 && dist > 14) {
            const pull = ((170 - dist) / 170) * 0.085;
            // Slight orbital swirl + attraction
            f.vx += (dx / dist) * pull - (dy / dist) * pull * 0.45;
            f.vy += (dy / dist) * pull + (dx / dist) * pull * 0.45;
          }
        }

        // Orbit nearest beacon
        for (let b = 0; b < beacons.length; b++) {
          const beacon = beacons[b];
          const dx = beacon.x - f.x;
          const dy = beacon.y - f.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 22) {
            const orbit = ((180 - dist) / 180) * 0.075;
            f.vx += (dx / dist) * orbit * 0.65 - (dy / dist) * orbit * 0.7;
            f.vy += (dy / dist) * orbit * 0.65 + (dx / dist) * orbit * 0.7;
          }
        }

        // Damping & max speed
        f.vx *= 0.965;
        f.vy *= 0.965;
        const speed = Math.hypot(f.vx, f.vy);
        if (speed > 2.4) {
          f.vx = (f.vx / speed) * 2.4;
          f.vy = (f.vy / speed) * 2.4;
        }

        f.x += f.vx;
        f.y += f.vy;

        if (f.x < -16) f.x = width + 16;
        if (f.x > width + 16) f.x = -16;
        if (f.y < -16) f.y = height + 16;
        if (f.y > height + 16) f.y = -16;
      }

      // Draw constellation hairline threads between nearby fireflies
      const linkDist = 92;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < fireflies.length; i++) {
        const a = fireflies[i];
        for (let j = i + 1; j < fireflies.length; j++) {
          const b = fireflies[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < linkDist) {
            const alpha = (1 - d / linkDist) * 0.22;
            ctx.strokeStyle = `rgba(${palette.line}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Connect to nearby beacons
        for (let k = 0; k < beacons.length; k++) {
          const beacon = beacons[k];
          const d = Math.hypot(a.x - beacon.x, a.y - beacon.y);
          if (d < 130) {
            const alpha = (1 - d / 130) * 0.35;
            ctx.strokeStyle = `rgba(${palette.line}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(beacon.x, beacon.y);
            ctx.stroke();
          }
        }
      }

      // Draw beacons
      for (let k = 0; k < beacons.length; k++) {
        const beacon = beacons[k];
        beacon.pulse += 0.045;
        const ringR = 10 + Math.sin(beacon.pulse) * 3;
        ctx.save();
        ctx.strokeStyle = `rgba(${palette.line}, 0.55)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(beacon.x, beacon.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = palette.beacon;
        ctx.shadowColor = palette.beacon;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(beacon.x, beacon.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw fireflies
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        const glow = 0.45 + 0.55 * ((Math.sin(f.phase) + 1) / 2);
        const col = palette.colors[f.colorIndex];

        ctx.save();
        ctx.globalAlpha = glow;
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 10 + glow * 8;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw click sparks
      for (let s = sparks.length - 1; s >= 0; s--) {
        const sp = sparks[s];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        sp.life -= sp.decay;
        if (sp.life <= 0) {
          sparks.splice(s, 1);
          continue;
        }
        const col = palette.colors[sp.colorIndex];
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, onClose]);

  return (
    <AnimatePresence>
      {active && (
        <>
          <canvas
            ref={canvasRef}
            className="fixed inset-0 z-30 pointer-events-none"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-16 left-4 z-40 header-surface border border-border rounded-full px-3 py-1 shadow-lg flex items-center gap-2 text-[11px] font-mono text-textII tecno-surface"
          >
            <SparklesIcon className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="hidden sm:inline">
              Fireflies · hold anywhere for beacon
            </span>
            <span className="sm:hidden">Fireflies</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Turn off fireflies"
              className="p-0.5 rounded-full text-textIII hover:text-textI transition-colors cursor-pointer"
            >
              <XMarkIcon className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
