"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

type Theme = "light" | "dark";
type Ctx = { theme: Theme; toggle: () => void; mounted: boolean };
const ThemeContext = createContext<Ctx>({ theme: "dark", toggle: () => {}, mounted: false });

// The wallet screens are designed dark first, so dark is the default until a visitor picks a theme.
function getTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const stored = localStorage.getItem("vt-theme") as Theme | null;
  return stored === "light" || stored === "dark" ? stored : "dark";
}

function subscribe() { return () => {}; }

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [theme, setTheme] = useState<Theme>(getTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggle = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("vt-theme", next);
      return next;
    });
  };

  return <ThemeContext.Provider value={{ theme, toggle, mounted }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
