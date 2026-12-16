"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDownIcon,
  HeartIcon as HeartOutlineIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import {
  MAX_LEVEL,
  MAX_LIVES,
  SPECIAL_WEAPONS,
  WEAPON_TIERS,
  getLevelConfig,
} from "./gameConfig";

const LEVEL_PRESETS = [1, 10, 25, 50, 75, 100];

export default function GameHud({
  hud,
  levelPickerOpen,
  onToggleLevelPicker,
  onSelectStartLevel,
  onOpenLeaderboard,
  onExit,
}) {
  const [displayedScore, setDisplayedScore] = useState(hud.score);
  const [recentGain, setRecentGain] = useState(null);
  const [pickerLevel, setPickerLevel] = useState(hud.level);

  const displayedScoreRef = useRef(hud.score);
  const prevScoreRef = useRef(hud.score);
  const gainTimerRef = useRef(null);

  // Sync picker slider when opening
  useEffect(() => {
    if (levelPickerOpen) {
      setPickerLevel(hud.level);
    }
  }, [levelPickerOpen, hud.level]);

  // Smoothly roll displayed score up as points increase + show +gain badge
  useEffect(() => {
    const target = hud.score;
    const delta = target - prevScoreRef.current;
    prevScoreRef.current = target;

    if (delta > 0) {
      setRecentGain({ amount: delta, key: Date.now() + Math.random() });
      if (gainTimerRef.current) clearTimeout(gainTimerRef.current);
      gainTimerRef.current = setTimeout(() => setRecentGain(null), 950);
    } else if (target < displayedScoreRef.current) {
      displayedScoreRef.current = target;
      setDisplayedScore(target);
      setRecentGain(null);
      return;
    }

    if (displayedScoreRef.current === target) return;

    let rafId = 0;
    const step = () => {
      const current = displayedScoreRef.current;
      const diff = target - current;
      if (Math.abs(diff) <= 1) {
        displayedScoreRef.current = target;
        setDisplayedScore(target);
        return;
      }
      const next = current + Math.ceil(diff * 0.28);
      displayedScoreRef.current = next;
      setDisplayedScore(next);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hud.score]);

  useEffect(() => {
    return () => {
      if (gainTimerRef.current) clearTimeout(gainTimerRef.current);
    };
  }, []);

  const tier = WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, hud.weaponTier - 1))];
  const specialMeta = hud.activeSpecial ? SPECIAL_WEAPONS[hud.activeSpecial] : null;
  const previewConfig = getLevelConfig(pickerLevel);
  const levelConfig = getLevelConfig(hud.level);

  return (
    <div
      data-asteroids-ui="true"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-1.5 max-w-[96vw]"
    >
      {/* Main HUD Pill */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="header-surface border border-border-strong rounded-full px-3 sm:px-4 py-1.5 shadow-xl flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 text-[11px] font-mono tecno-surface"
      >
        {/* Rolling Score + Gain */}
        <div className="relative flex items-center gap-1.5">
          <motion.span
            key={hud.score > 0 ? Math.floor(hud.score / 50) : "zero"}
            initial={hud.score > 0 ? { scale: 1.08 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.16 }}
            className="text-textI font-semibold tabular-nums"
          >
            {displayedScore.toLocaleString()} pts
          </motion.span>

          <AnimatePresence>
            {recentGain && (
              <motion.span
                key={recentGain.key}
                initial={{ opacity: 0, y: 4, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                className="text-[10px] font-semibold text-status tabular-nums"
              >
                +{recentGain.amount.toLocaleString()}
              </motion.span>
            )}
          </AnimatePresence>

          {hud.combo > 1 && (
            <span className="px-1.5 py-0.5 rounded-full bg-accent-muted text-accent font-semibold text-[10px]">
              x{hud.combo}
            </span>
          )}
        </div>

        <span className="text-textIII" aria-hidden="true">
          ·
        </span>

        {/* Personal High Score */}
        <div
          className={`flex items-center gap-1 tabular-nums ${
            hud.isNewHighScore ? "text-status font-semibold" : "text-textII"
          }`}
          title="Saved Personal Best"
        >
          <span>BEST {hud.highScore.toLocaleString()}</span>
          {hud.isNewHighScore && (
            <span className="px-1.5 py-0.5 rounded-full bg-accent-muted text-[9px] uppercase tracking-wider text-status">
              New
            </span>
          )}
        </div>

        <span className="text-textIII" aria-hidden="true">
          ·
        </span>

        {/* Level 1-100 Button */}
        <button
          type="button"
          onClick={onToggleLevelPicker}
          title="Select Difficulty Level (1-100)"
          aria-expanded={levelPickerOpen}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-border hover:border-border-strong bg-bg-secondary/70 text-textI transition-colors cursor-pointer"
        >
          <span className="font-semibold tabular-nums">
            LV {hud.level}/{MAX_LEVEL}
          </span>
          <span className="hidden md:inline text-textIII">· {levelConfig.tierName}</span>
          <ChevronDownIcon className="w-3 h-3 text-textIII" />
        </button>

        <span className="text-textIII" aria-hidden="true">
          ·
        </span>

        {/* 3 Hearts Lives Indicator */}
        <div
          className="flex items-center gap-0.5"
          aria-label={`${hud.lives} of ${MAX_LIVES} lives remaining`}
          title={`${hud.lives} / ${MAX_LIVES} Lives`}
        >
          {Array.from({ length: MAX_LIVES }, (_, idx) => {
            const alive = idx < hud.lives;
            return (
              <motion.span
                key={idx}
                initial={false}
                animate={alive ? { scale: 1, opacity: 1 } : { scale: 0.85, opacity: 0.4 }}
                transition={{ type: "spring", stiffness: 450, damping: 24 }}
                className="inline-flex"
              >
                {alive ? (
                  <HeartSolidIcon className="w-3.5 h-3.5 text-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.55)]" />
                ) : (
                  <HeartOutlineIcon className="w-3.5 h-3.5 text-textIII" />
                )}
              </motion.span>
            );
          })}
        </div>

        <span className="h-3 w-px bg-border" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenLeaderboard}
          title="Leaderboard"
          aria-label="Open Leaderboard"
          className="inline-flex items-center gap-1 text-textII hover:text-textI transition-colors cursor-pointer"
        >
          <TrophyIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ranks</span>
        </button>

        <button
          type="button"
          onClick={onExit}
          title="Exit (Esc)"
          aria-label="Exit game"
          className="inline-flex items-center gap-1 text-textII hover:text-textI transition-colors cursor-pointer"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Esc</span>
        </button>
      </motion.div>

      {/* Secondary Weapon & Upgrade Status Strip */}
      <div className="header-surface border border-border rounded-full px-3 py-1 shadow-md flex items-center gap-2 text-[10px] font-mono text-textII tecno-surface">
        <span className="inline-flex items-center gap-1 text-textI font-medium">
          <SparklesIcon className="w-3 h-3 text-accent" />
          {tier.shortName}
        </span>

        {specialMeta && hud.specialTimeLeftMs > 0 && (
          <>
            <span className="text-textIII">·</span>
            <span className="inline-flex items-center gap-1.5 text-status font-semibold">
              <span>
                {specialMeta.shortLabel} {Math.ceil(hud.specialTimeLeftMs / 1000)}s
              </span>
              <span className="w-10 h-1 rounded-full bg-bg-tertiary overflow-hidden inline-block">
                <span
                  className="block h-full bg-status transition-all duration-150"
                  style={{
                    width: `${Math.max(
                      6,
                      Math.min(100, (hud.specialTimeLeftMs / specialMeta.durationMs) * 100)
                    )}%`,
                  }}
                />
              </span>
            </span>
          </>
        )}

        {hud.hasShield && (
          <>
            <span className="text-textIII">·</span>
            <span className="inline-flex items-center gap-0.5 text-sky-400 font-semibold">
              <ShieldCheckIcon className="w-3 h-3" />
              SHIELD
            </span>
          </>
        )}

        <span className="hidden sm:inline text-textIII">·</span>
        <span className="hidden sm:inline text-textIII tabular-nums">
          {hud.elementsBlasted} blasted
        </span>
      </div>

      {/* Level 1-100 Difficulty Selector Popover */}
      <AnimatePresence>
        {levelPickerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="w-72 sm:w-80 rounded-xl border border-border-strong header-surface p-3.5 shadow-2xl space-y-3 tecno-surface text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display font-semibold text-textI">
                  Select Difficulty Level
                </p>
                <p className="font-mono text-[10px] text-textIII">
                  Paused · Levels 1 to 100
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-accent-muted font-mono text-[11px] font-semibold text-accent">
                LV {previewConfig.level} · {previewConfig.tierName}
              </span>
            </div>

            <input
              type="range"
              min={1}
              max={MAX_LEVEL}
              value={pickerLevel}
              onChange={(e) => setPickerLevel(Number(e.target.value))}
              aria-label="Difficulty level slider from 1 to 100"
              className="w-full accent-current cursor-pointer"
            />

            <div className="grid grid-cols-6 gap-1">
              {LEVEL_PRESETS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setPickerLevel(lvl)}
                  className={`py-1 rounded font-mono text-[10px] border transition-colors cursor-pointer ${
                    pickerLevel === lvl
                      ? "pill-active"
                      : "border-border text-textII hover:text-textI hover:border-border-strong"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-border bg-bgColor/70 px-2.5 py-2 font-mono text-[10px] text-textII grid grid-cols-2 gap-y-1">
              <span>Speed: {previewConfig.speedMult}x</span>
              <span>Score: {previewConfig.scoreMult}x</span>
              <span>Rocks: {previewConfig.asteroidCount}</span>
              <span>
                Hostiles: {previewConfig.enemyCount}
                {previewConfig.isBossLevel ? " + BOSS" : ""}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onToggleLevelPicker}
                className="pill-inactive px-3 py-1 rounded-md font-mono text-[11px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSelectStartLevel(pickerLevel)}
                className="btn-primary px-3 py-1 rounded-md font-mono text-[11px] font-medium cursor-pointer"
              >
                Jump to Lv {pickerLevel}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
