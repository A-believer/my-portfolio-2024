"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { SunIcon, MoonIcon, BoltIcon } from "@heroicons/react/24/outline";
import { useTheme } from "../context/ThemeContext";

const THEME_OPTIONS = [
  { id: "dark", label: "Dark", Icon: MoonIcon },
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "tecno", label: "Tecno", Icon: BoltIcon },
];

export default function ThemeSwitcher() {
  const { theme, setTheme, mounted } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef(null);
  const itemsRef = useRef([]);

  useEffect(() => {
    if (!expanded) return;

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };

    const handleEsc = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const validItems = itemsRef.current.filter(Boolean);
    if (validItems.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        validItems,
        { opacity: 0, scale: 0.78, x: 8 },
        {
          opacity: 1,
          scale: 1,
          x: 0,
          duration: 0.28,
          stagger: 0.045,
          ease: "back.out(1.6)",
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [expanded]);

  const currentOption =
    THEME_OPTIONS.find((opt) => opt.id === theme) || THEME_OPTIONS[0];
  const ActiveIcon = mounted ? currentOption.Icon : MoonIcon;

  const handleSelect = (nextId, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
    setTheme(nextId, origin);
    setExpanded(false);
  };

  return (
    <div ref={containerRef} className="relative flex items-center">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 460, damping: 32 }}
        className="flex items-center rounded-full border border-border bg-bg-secondary/90 p-0.5 shadow-sm overflow-hidden"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {!expanded ? (
            <motion.button
              key="collapsed-trigger"
              type="button"
              layout
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.16 }}
              onClick={() => setExpanded(true)}
              aria-label={`Theme: ${currentOption.label}. Click to switch theme`}
              title={`Theme: ${currentOption.label}`}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs text-textI hover:bg-accent-muted transition-colors cursor-pointer"
            >
              <ActiveIcon className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline font-mono text-[11px]">
                {mounted ? currentOption.label : "Dark"}
              </span>
            </motion.button>
          ) : (
            <motion.div
              key="expanded-options"
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center gap-0.5"
            >
              {THEME_OPTIONS.map((opt, idx) => {
                const Icon = opt.Icon;
                const isActive = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    ref={(el) => {
                      itemsRef.current[idx] = el;
                    }}
                    type="button"
                    onClick={(e) => handleSelect(opt.id, e)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                      isActive ? "pill-active" : "text-textII hover:text-textI"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
