"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";

export const THEMES = ["dark", "light", "tecno"];

const ThemeContext = createContext({
  theme: "dark",
  setTheme: () => {},
  mounted: false,
  transitionOrigin: null,
  transitionKey: 0,
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("dark");
  const [mounted, setMounted] = useState(false);
  const [transitionOrigin, setTransitionOrigin] = useState(null);
  const [transitionKey, setTransitionKey] = useState(0);

  useEffect(() => {
    setMounted(true);
    try {
      const storedTheme = localStorage.getItem("theme");
      const initialTheme = THEMES.includes(storedTheme) ? storedTheme : "dark";
      setThemeState(initialTheme);
      document.documentElement.setAttribute("data-theme", initialTheme);
    } catch {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const setTheme = useCallback((nextTheme, origin = null) => {
    if (!THEMES.includes(nextTheme)) return;
    setTransitionOrigin(origin);
    setTransitionKey((prev) => prev + 1);
    setThemeState(nextTheme);
    try {
      localStorage.setItem("theme", nextTheme);
    } catch {}
    document.documentElement.setAttribute("data-theme", nextTheme);
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, mounted, transitionOrigin, transitionKey }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
