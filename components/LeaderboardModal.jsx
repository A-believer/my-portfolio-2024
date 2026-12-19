"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TrophyIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useToast } from "../context/ToastContext";
import { MAX_LEVEL, savePlayerProfile } from "./asteroids/gameConfig";
import { getDeviceIdentity } from "./asteroids/deviceInfo";

export default function LeaderboardModal({
  open,
  onClose,
  mode = "view", // "view" | "gameover"
  score = 0,
  wave = 1,
  elementsBlasted = 0,
  highScore = 0,
  isNewHighScore = false,
  victory = false,
  defaultPlayerName = "",
  onPlayerNameSaved,
  onPlayAgain,
}) {
  const { toast } = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [savedInfo, setSavedInfo] = useState(null); // { id, rank, status, previousBest, score }
  const [deviceEntry, setDeviceEntry] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSavedInfo(null);
    setError("");
    if (defaultPlayerName) {
      setPlayerName((prev) => prev || defaultPlayerName);
    }
    setLoading(true);
    fetch("/api/leaderboard")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.entries)) {
          setEntries(data.entries);
        }
        setDeviceEntry(data?.deviceEntry || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, defaultPlayerName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSaveScore = async (e) => {
    e.preventDefault();
    const trimmed = playerName.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError("");
    try {
      const { deviceId, deviceInfo } = getDeviceIdentity();
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: trimmed,
          score,
          wave,
          elementsBlasted,
          deviceId,
          deviceInfo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not save your score.";
        setError(msg);
        toast.error(msg);
        return;
      }

      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
      if (data.entry) {
        setDeviceEntry({ ...data.entry, rank: data.rank });
      }
      savePlayerProfile({ lastPlayerName: trimmed });
      if (onPlayerNameSaved) onPlayerNameSaved(trimmed);
      setSavedInfo({
        id: data.entry?.id,
        rank: data.rank,
        status: data.status || "created",
        previousBest: Number(data.previousBest) || 0,
        score: Number(data.entry?.score) || score,
      });

      if (data.status === "kept_best") {
        toast.info(
          `One entry per device — kept your higher best of ${(
            Number(data.previousBest) || score
          ).toLocaleString()} pts (#${data.rank}).`,
          "Best Score Kept"
        );
      } else if (data.status === "updated") {
        toast.success(
          `New personal best! Updated your entry to #${data.rank}.`,
          "Score Updated"
        );
      } else {
        toast.success(
          `Saved! You ranked #${data.rank} on the leaderboard.`,
          "Score Recorded"
        );
      }
    } catch {
      const msg = "Network error while saving score.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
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
            aria-label="Page Asteroids Leaderboard"
            className="tecno-surface w-full max-w-md rounded-xl border border-border-strong bg-bg-secondary p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <TrophyIcon className="w-4 h-4 text-accent shrink-0" />
                <div>
                  <h2 className="tecno-heading font-display text-base font-bold text-textI">
                    {mode === "gameover"
                      ? victory
                        ? `Level ${MAX_LEVEL} Cleared!`
                        : "Game Over"
                      : "Asteroids Leaderboard"}
                  </h2>
                  <p className="text-[11px] font-mono text-textIII">
                    {mode === "gameover"
                      ? `Score ${score.toLocaleString()} · Level ${wave}/${MAX_LEVEL} · ${elementsBlasted} blasted`
                      : highScore > 0
                      ? `Top global scores · Your Best: ${highScore.toLocaleString()}`
                      : "Top global scores"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close leaderboard"
                className="p-1 rounded-md text-textIII hover:text-textI transition-colors cursor-pointer"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {mode === "gameover" && highScore > 0 && (
              <div
                className={`px-3 py-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                  isNewHighScore
                    ? "border-border-strong bg-accent-muted text-status font-semibold"
                    : "border-border bg-bgColor/70 text-textII"
                }`}
              >
                <span>
                  {isNewHighScore ? "New Personal Best Saved!" : "Personal Best"}
                </span>
                <span className="tabular-nums text-textI">
                  {highScore.toLocaleString()} pts
                </span>
              </div>
            )}

            {mode === "gameover" && score > 0 && !savedInfo && (
              <form
                onSubmit={handleSaveScore}
                className="space-y-2.5 p-3 rounded-lg border border-border bg-bgColor/70"
              >
                <label
                  htmlFor="lb-player-name"
                  className="font-mono text-[11px] text-textII block"
                >
                  Save your score to the leaderboard
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="lb-player-name"
                    type="text"
                    required
                    maxLength={24}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Your callsign / name"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-md bg-bg-secondary border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary px-3 py-1.5 rounded-md text-xs font-mono font-medium disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {submitting ? "Saving..." : "Save"}
                  </button>
                </div>
                {error && (
                  <p className="text-[11px] font-mono text-red-400" role="alert">
                    {error}
                  </p>
                )}
              </form>
            )}

            {mode === "gameover" &&
              deviceEntry &&
              !savedInfo &&
              score > 0 &&
              deviceEntry.score >= score && (
                <div className="px-3 py-2 rounded-lg border border-border bg-bgColor/70 text-[11px] font-mono text-textII">
                  One entry per device: this device already holds{" "}
                  <span className="text-textI font-semibold">
                    {deviceEntry.score.toLocaleString()} pts (#{deviceEntry.rank})
                  </span>
                  . Submitting won&apos;t create a duplicate.
                </div>
              )}

            {savedInfo && (
              <div className="px-3 py-2 rounded-lg border border-border bg-accent-muted text-xs font-mono text-status">
                {savedInfo.status === "kept_best"
                  ? `One entry per device — kept your higher best of ${savedInfo.previousBest.toLocaleString()} pts (#${savedInfo.rank}).`
                  : savedInfo.status === "updated"
                  ? `Updated your device entry! Ranked #${savedInfo.rank} globally.`
                  : `Ranked #${savedInfo.rank} globally!`}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-textIII border-b border-hairline pb-1.5">
                <span>Top Pilots</span>
                <span>Score · Level</span>
              </div>

              {loading ? (
                <p className="text-xs font-mono text-textIII py-4 text-center">
                  Loading leaderboard...
                </p>
              ) : entries.length === 0 ? (
                <p className="text-xs text-textIII py-4 text-center">
                  No scores yet—play a round and claim #1!
                </p>
              ) : (
                <ul className="divide-y divide-hairline max-h-56 overflow-y-auto">
                  {entries.map((row, idx) => {
                    const isMine =
                      (savedInfo && savedInfo.id === row.id) ||
                      (deviceEntry && deviceEntry.id === row.id);
                    return (
                      <li
                        key={row.id}
                        className={`py-2 px-2 rounded flex items-center justify-between gap-3 text-xs ${
                          isMine ? "bg-accent-muted font-medium" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-textIII w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="text-textI truncate">
                            {row.player_name}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-textII shrink-0 tabular-nums">
                          <span className="text-textI font-medium">
                            {row.score.toLocaleString()}
                          </span>
                          <span className="text-textIII"> · Lv{row.wave}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-hairline">
              {onPlayAgain && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="btn-primary px-3.5 py-1.5 rounded-md text-xs font-mono font-medium cursor-pointer"
                >
                  Play Again
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="pill-inactive px-3.5 py-1.5 rounded-md text-xs font-mono cursor-pointer"
              >
                {mode === "gameover" ? "Exit Game" : "Close"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
