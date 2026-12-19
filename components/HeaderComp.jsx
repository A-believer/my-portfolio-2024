"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PROFILE } from "../data/portfolio";
import MaltIcon from "./icons/MaltIcon";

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
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-center">
        <nav aria-label="Primary navigation" className="overflow-x-auto no-scrollbar">
          <ul className="flex items-center justify-center gap-1 sm:gap-2 text-xs">
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(tab.href);

              return (
                <li key={tab.href} className="relative shrink-0">
                  <Link
                    href={tab.href}
                    className={`relative z-10 inline-block px-2.5 sm:px-3 py-1 rounded-md transition-colors ${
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
            <li className="shrink-0 flex items-center pl-1 sm:pl-1.5">
              <span className="h-3.5 w-px bg-border mr-1.5 sm:mr-2" aria-hidden="true" />
              <a
                href={PROFILE.buyMeAMaltUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buy me a malt"
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md border border-border bg-bg-secondary/70 hover:border-border-strong text-textI transition-colors"
              >
                <MaltIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">Buy me a malt</span>
                <span className="sm:hidden">Malt</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
