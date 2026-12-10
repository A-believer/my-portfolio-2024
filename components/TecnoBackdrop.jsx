"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useTheme } from "../context/ThemeContext";

export default function TecnoBackdrop() {
  const { theme, mounted } = useTheme();
  const scanlineRef = useRef(null);
  const glowLeftRef = useRef(null);
  const glowRightRef = useRef(null);

  useEffect(() => {
    if (!mounted || theme !== "tecno") return;

    const ctx = gsap.context(() => {
      if (scanlineRef.current) {
        gsap.fromTo(
          scanlineRef.current,
          { yPercent: -10 },
          {
            yPercent: 110,
            duration: 6,
            repeat: -1,
            ease: "none",
          }
        );
      }

      if (glowLeftRef.current) {
        gsap.to(glowLeftRef.current, {
          opacity: 0.28,
          scale: 1.08,
          duration: 4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (glowRightRef.current) {
        gsap.to(glowRightRef.current, {
          opacity: 0.24,
          scale: 1.12,
          duration: 5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    });

    return () => ctx.revert();
  }, [mounted, theme]);

  if (!mounted || theme !== "tecno") return null;

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle cyber grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0, 240, 255, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 240, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* Ambient neon orbs */}
      <div
        ref={glowLeftRef}
        className="absolute -top-28 -left-24 w-96 h-96 rounded-full opacity-15 blur-[110px]"
        style={{ background: "radial-gradient(circle, #00F0FF 0%, transparent 70%)" }}
      />
      <div
        ref={glowRightRef}
        className="absolute bottom-0 -right-24 w-96 h-96 rounded-full opacity-15 blur-[120px]"
        style={{ background: "radial-gradient(circle, #FF2A85 0%, transparent 70%)" }}
      />

      {/* Sweeping HUD scanline */}
      <div
        ref={scanlineRef}
        className="absolute inset-x-0 top-0 h-24 opacity-20"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgba(0, 240, 255, 0.25), transparent)",
        }}
      />

      {/* Corner HUD brackets */}
      <div className="hidden sm:block absolute bottom-4 left-4 w-5 h-5 border-b border-l border-[#00F0FF]/50" />
      <div className="hidden sm:block absolute bottom-4 right-4 w-5 h-5 border-b border-r border-[#FF2A85]/50" />
    </div>
  );
}
