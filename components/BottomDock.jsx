"use client";

import VisitorClock from "./VisitorClock";
import ThemeSwitcher from "./ThemeSwitcher";

export default function BottomDock() {
  return (
    <div className="fixed bottom-4 right-4 z-50 asteroids-hide-when-playing transition-opacity duration-150">
      <div className="header-surface border border-border rounded-full px-3 py-1 shadow-lg flex items-center gap-2.5 tecno-surface">
        <div className="hidden sm:block">
          <VisitorClock />
        </div>
        <div className="sm:hidden">
          <VisitorClock compact />
        </div>
        <span className="h-3.5 w-px bg-border" aria-hidden="true" />
        <ThemeSwitcher />
      </div>
    </div>
  );
}
