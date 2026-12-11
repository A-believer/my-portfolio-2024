"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import {
  SunIcon,
  MoonIcon,
  BoltIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";
import { useTheme } from "../context/ThemeContext";

const THEME_OPTIONS = [
  { id: "dark", label: "Dark", Icon: MoonIcon },
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "tecno", label: "Tecno", Icon: BoltIcon },
];

export default function ThemeSwitcher() {
  const { theme, setTheme, mounted } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const itemsRef = useRef([]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const validItems = itemsRef.current.filter(Boolean);
    if (validItems.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        validItems,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.2,
          stagger: 0.04,
          ease: "power2.out",
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [open]);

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
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${mounted ? currentOption.label : "Dark"}. Toggle theme menu`}
        title={`Theme: ${mounted ? currentOption.label : "Dark"}`}
        className="flex items-center justify-center p-1.5 rounded-full text-textI hover:bg-accent-muted transition-colors cursor-pointer"
      >
        <ActiveIcon className="w-4 h-4 text-accent shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Theme selector"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 bottom-full mb-2.5 w-36 rounded-xl border border-border-strong bg-bg-secondary shadow-xl p-1 z-50 tecno-surface"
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
                  role="menuitemradio"
                  aria-checked={isActive}
                  type="button"
                  onClick={(e) => handleSelect(opt.id, e)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                    isActive
                      ? "pill-active"
                      : "text-textII hover:text-textI hover:bg-bg-tertiary"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </span>
                  {isActive && <CheckIcon className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
