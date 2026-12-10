"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import VisitorClock from "./VisitorClock";
import ThemeSwitcher from "./ThemeSwitcher";

const NAV_TABS = [
  { href: "/", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/ideas", label: "Idea" },
  { href: "/guestbook", label: "Guestbook" },
  { href: "/contact", label: "Contact" },
];

export default function HeaderComp() {
  const pathname = usePathname();

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-hairline header-surface">
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <nav aria-label="Primary navigation" className="overflow-x-auto no-scrollbar">
          <ul className="flex items-center gap-1 sm:gap-1.5 text-xs">
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(tab.href);

              return (
                <li key={tab.href} className="relative shrink-0">
                  <Link
                    href={tab.href}
                    className={`relative z-10 inline-block px-2.5 py-1 rounded-md transition-colors ${
                      isActive
                        ? "text-textI font-medium"
                        : "text-textII hover:text-textI"
                    }`}
                  >
                    {tab.label}
                  </Link>
                  {isActive && (
                    <motion.span
                      layoutId="header-active-tab"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-accent-muted border border-border -z-0"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden xs:block sm:block">
            <VisitorClock compact />
          </div>
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
