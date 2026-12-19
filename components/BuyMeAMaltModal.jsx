"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { PROFILE } from "../data/portfolio";
import MaltIcon from "./icons/MaltIcon";

export default function BuyMeAMaltModal({
  open,
  onClose,
  context = "guestbook", // "guestbook" | "game"
  meta = null,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const isGame = context === "game";
  const heading = isGame
    ? meta?.victory
      ? "Level 100 Cleared!"
      : "Great run, Pilot!"
    : "Thanks for signing!";

  const bodyCopy = isGame
    ? "Hope you enjoyed blasting asteroids and tearing up the page. If it put a smile on your face, fuel the next build with a cold malt."
    : meta?.name
    ? `Appreciate you dropping a note, ${meta.name}! If you like what I'm building here, feel free to support me with a cold malt.`
    : "Appreciate you dropping a note! If you like what I'm building here, feel free to support me with a cold malt.";

  const hasGameStats = isGame && Number(meta?.score) > 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            data-asteroids-ui="true"
            role="dialog"
            aria-modal="true"
            aria-label="Buy David Abolade a Malt"
            className="tecno-surface w-full max-w-sm rounded-xl border border-border-strong bg-bg-secondary p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg border border-border bg-accent-muted text-amber-400 shrink-0">
                  <MaltIcon className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="tecno-heading font-display text-base font-bold text-textI">
                    {heading}
                  </h2>
                  {hasGameStats && (
                    <p className="text-[11px] font-mono text-textIII tabular-nums">
                      Score {Number(meta.score).toLocaleString()} pts · Level{" "}
                      {Number(meta.wave) || 1}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close popup"
                className="p-1 rounded-md text-textIII hover:text-textI transition-colors cursor-pointer"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-textII leading-relaxed">{bodyCopy}</p>

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-hairline">
              <button
                type="button"
                onClick={onClose}
                className="pill-inactive px-3.5 py-1.5 rounded-md text-xs font-mono cursor-pointer"
              >
                Maybe later
              </button>
              <a
                href={PROFILE.buyMeAMaltUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-mono font-medium cursor-pointer"
              >
                <MaltIcon className="w-3.5 h-3.5" />
                <span>Buy me a malt</span>
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
