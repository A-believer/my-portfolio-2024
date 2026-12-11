"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import HeaderComp from "./HeaderComp";
import BottomDock from "./BottomDock";
import ToastViewport from "./ToastViewport";
import TecnoBackdrop from "./TecnoBackdrop";
import PageTransition from "./PageTransition";
import GimmickManager from "./GimmickManager";
import { useTheme } from "../context/ThemeContext";

const PULSE_COLORS = {
  dark: "rgba(237, 237, 237, 0.14)",
  light: "rgba(24, 24, 27, 0.12)",
  tecno: "rgba(0, 240, 255, 0.24)",
};

export default function AppShell({ children }) {
  const { theme, transitionOrigin, transitionKey } = useTheme();
  const pulseRef = useRef(null);

  useEffect(() => {
    if (!transitionKey || !pulseRef.current) return;

    const x = transitionOrigin?.x ?? Math.round(window.innerWidth - 56);
    const y = transitionOrigin?.y ?? Math.round(window.innerHeight - 32);
    const el = pulseRef.current;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          clipPath: `circle(0px at ${x}px ${y}px)`,
          opacity: 0.9,
        },
        {
          clipPath: `circle(140vmax at ${x}px ${y}px)`,
          opacity: 0,
          duration: 0.62,
          ease: "power3.out",
        }
      );
    });

    return () => ctx.revert();
  }, [transitionKey, transitionOrigin]);

  return (
    <div className="relative min-h-screen w-full bg-bgColor text-textI selection:bg-btn selection:text-btn">
      <TecnoBackdrop />

      {/* Radial theme transition pulse centered on the theme toggle */}
      <div
        ref={pulseRef}
        className="fixed inset-0 z-40 pointer-events-none opacity-0"
        style={{ backgroundColor: PULSE_COLORS[theme] || PULSE_COLORS.dark }}
        aria-hidden="true"
      />

      <HeaderComp />
      <ToastViewport />
      <GimmickManager />

      <main className="relative z-10 max-w-[680px] mx-auto px-5 sm:px-6 pt-24 pb-24">
        <PageTransition>{children}</PageTransition>
      </main>

      <BottomDock />
    </div>
  );
}
