"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  RocketLaunchIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/outline";
import FireflyField from "./FireflyField";
import PageAsteroidsGame from "./PageAsteroidsGame";
import LeaderboardModal from "./LeaderboardModal";
import BuyMeAMaltModal from "./BuyMeAMaltModal";
import { loadPlayerProfile } from "./asteroids/gameConfig";

const HOLD_DURATION_MS = 450;

function isEditableFocused(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.isContentEditable);
}

export default function GimmickManager() {
  const [firefliesActive, setFirefliesActive] = useState(false);
  const [gameActive, setGameActive] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [holdTarget, setHoldTarget] = useState(null); // null | { key: "s" | "f", label: string }
  const [savedBest, setSavedBest] = useState(0);
  const [savedPlayerName, setSavedPlayerName] = useState("");
  const [maltPrompt, setMaltPrompt] = useState(null);

  const holdTimerRef = useRef(null);
  const heldKeyRef = useRef(null);
  const gameActiveRef = useRef(gameActive);

  useEffect(() => {
    gameActiveRef.current = gameActive;
    const profile = loadPlayerProfile();
    setSavedBest(profile.highScore);
    setSavedPlayerName(profile.lastPlayerName);
  }, [gameActive]);

  useEffect(() => {
    const clearHold = () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      heldKeyRef.current = null;
      setHoldTarget(null);
    };

    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (isEditableFocused(e.target)) return;
      if (gameActiveRef.current) return;
      if (typeof e.key !== "string") return;

      const key = e.key.toLowerCase();
      if (key !== "s" && key !== "f") return;
      if (heldKeyRef.current === key) return;

      clearHold();
      heldKeyRef.current = key;
      setHoldTarget({
        key,
        label: key === "s" ? "Hold S · Page Asteroids" : "Hold F · Fireflies",
      });

      holdTimerRef.current = setTimeout(() => {
        if (key === "s") {
          setLeaderboardOpen(false);
          setGameActive(true);
        } else if (key === "f") {
          setFirefliesActive((prev) => !prev);
        }
        clearHold();
      }, HOLD_DURATION_MS);
    };

    const onKeyUp = (e) => {
      if (typeof e.key !== "string") return;
      if (e.key.toLowerCase() === heldKeyRef.current) {
        clearHold();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearHold);

    return () => {
      clearHold();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearHold);
    };
  }, []);

  return (
    <>
      <FireflyField
        active={firefliesActive}
        onClose={() => setFirefliesActive(false)}
      />

      <PageAsteroidsGame
        active={gameActive}
        onClose={(summary) => {
          setGameActive(false);
          if (summary?.finished) {
            setMaltPrompt(summary);
          }
        }}
      />

      <LeaderboardModal
        open={leaderboardOpen && !gameActive}
        mode="view"
        highScore={savedBest}
        defaultPlayerName={savedPlayerName}
        onPlayerNameSaved={(name) => setSavedPlayerName(name)}
        onClose={() => setLeaderboardOpen(false)}
      />

      <BuyMeAMaltModal
        open={Boolean(maltPrompt)}
        onClose={() => setMaltPrompt(null)}
        context="game"
        meta={maltPrompt}
      />

      {/* Hold-key progress pill */}
      <AnimatePresence>
        {holdTarget && (
          <motion.div
            data-asteroids-ui="true"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.14 }}
            className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[65] w-48 rounded-lg border border-border-strong header-surface px-3 py-2 shadow-xl space-y-1.5 tecno-surface"
          >
            <p className="font-mono text-[11px] text-textI text-center">
              {holdTarget.label}
            </p>
            <div className="h-1 w-full rounded-full bg-bg-tertiary overflow-hidden">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: HOLD_DURATION_MS / 1000, ease: "linear" }}
                className="h-full bg-accent rounded-full"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-left subtle gimmick launcher dock */}
      {!gameActive && (
        <div className="fixed bottom-4 left-4 z-40">
          <div className="header-surface border border-border rounded-full px-1.5 py-1 shadow-lg flex items-center gap-0.5 tecno-surface">
            <button
              type="button"
              onClick={() => {
                setLeaderboardOpen(false);
                setGameActive(true);
              }}
              title={
                savedBest > 0
                  ? `Page Asteroids · Best: ${savedBest.toLocaleString()} (Hold S)`
                  : "Page Asteroids (or hold S)"
              }
              aria-label="Play Page Asteroids (or hold S)"
              className="p-1.5 rounded-full text-textII hover:text-textI hover:bg-accent-muted transition-colors cursor-pointer"
            >
              <RocketLaunchIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setFirefliesActive((prev) => !prev)}
              aria-pressed={firefliesActive}
              title="Fireflies (or hold F)"
              aria-label="Toggle Fireflies (or hold F)"
              className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                firefliesActive
                  ? "pill-active"
                  : "border-transparent text-textII hover:text-textI hover:bg-accent-muted"
              }`}
            >
              <SparklesIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setLeaderboardOpen(true)}
              title="Asteroids Leaderboard"
              aria-label="Open Asteroids Leaderboard"
              className="p-1.5 rounded-full text-textII hover:text-textI hover:bg-accent-muted transition-colors cursor-pointer"
            >
              <TrophyIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
