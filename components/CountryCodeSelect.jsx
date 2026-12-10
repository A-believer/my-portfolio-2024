"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { COUNTRY_CODES } from "../data/countryCodes";

export default function CountryCodeSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const selected = useMemo(
    () =>
      COUNTRY_CODES.find((c) => `${c.code}:${c.dial}` === value) ||
      COUNTRY_CODES.find((c) => c.dial === value) ||
      COUNTRY_CODES.find((c) => c.code === "NG") ||
      COUNTRY_CODES[0],
    [value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dial.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => searchRef.current?.focus(), 20);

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
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select country calling code"
        className="h-full min-w-[104px] px-2.5 py-2 rounded-md bg-bgColor border border-border hover:border-border-strong text-xs font-mono text-textI flex items-center justify-between gap-1.5 cursor-pointer transition-colors"
      >
        <span>
          {selected.code} {selected.dial}
        </span>
        <ChevronDownIcon className="w-3.5 h-3.5 text-textII shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 mt-1.5 w-64 rounded-lg border border-border-strong bg-bg-secondary shadow-xl z-50 overflow-hidden"
          >
            <div className="p-2 border-b border-border flex items-center gap-2 bg-bgColor">
              <MagnifyingGlassIcon className="w-3.5 h-3.5 text-textIII shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or +code..."
                className="w-full bg-transparent text-xs text-textI placeholder:text-textIII focus:outline-none"
              />
            </div>

            <ul
              role="listbox"
              className="max-h-52 overflow-y-auto divide-y divide-hairline"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-2.5 text-xs text-textIII font-mono">
                  No matching country
                </li>
              ) : (
                filtered.map((c) => {
                  const key = `${c.code}:${c.dial}`;
                  const isSelected = `${selected.code}:${selected.dial}` === key;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(key, c);
                          setOpen(false);
                          setQuery("");
                        }}
                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-accent-muted text-textI font-medium"
                            : "text-textII hover:bg-bg-tertiary hover:text-textI"
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        <span className="font-mono text-[11px] text-textIII shrink-0">
                          {c.code} {c.dial}
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
