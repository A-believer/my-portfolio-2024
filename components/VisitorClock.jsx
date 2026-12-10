"use client";

import { useEffect, useState } from "react";

function formatVisitorClock(date) {
  const options = {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  };
  const time = new Intl.DateTimeFormat(undefined, options).format(date);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const city = tz.includes("/")
    ? tz.split("/").pop().replaceAll("_", " ")
    : tz || "Local";

  return { time, city };
}

export default function VisitorClock({ compact = false }) {
  const [clock, setClock] = useState(null);

  useEffect(() => {
    const update = () => setClock(formatVisitorClock(new Date()));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  if (!clock) {
    return (
      <span
        className="font-mono text-xs text-textIII tabular-nums"
        aria-label="Visitor local time"
      >
        --:--:--
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 font-mono text-xs text-textII tabular-nums"
      title={`Your local time (${clock.city})`}
    >
      {!compact && <span className="text-textIII">{clock.city}</span>}
      {!compact && <span className="text-textIII">·</span>}
      <span>{clock.time}</span>
    </span>
  );
}
