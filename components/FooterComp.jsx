"use client";

import { useEffect, useState } from "react";
import SocialIcons from "./SocialIcons";
import VisitorClock from "./VisitorClock";

export default function FooterComp() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="pt-8 pb-14 border-t border-hairline text-xs text-textIII space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <SocialIcons compact />
        <div className="flex items-center gap-4">
          <VisitorClock compact />
          <a href="#" className="editorial-link text-textII">
            Back to top ↑
          </a>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p>© {year} David Abolade. Built with Next.js.</p>
        <p className="font-mono text-[11px]">Lagos, Nigeria · Remote Worldwide</p>
      </div>
    </footer>
  );
}
