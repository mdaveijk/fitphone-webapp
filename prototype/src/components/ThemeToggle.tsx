import { Moon, Sun } from "lucide-react";
import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

type Theme = "light" | "dark";
const THEME_KEY = "fitphone.theme";
const SYSTEM_DARK = "(prefers-color-scheme: dark)";
const ThemeContext = createContext<{ isDark: boolean; toggleTheme: () => void } | null>(null);

function readTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Use the system preference when storage is unavailable.
  }
  return null;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(SYSTEM_DARK).matches);
  const isDark = preference ? preference === "dark" : systemDark;

  useLayoutEffect(() => {
    document.documentElement.dataset.colorScheme = isDark ? "dark" : "light";
  }, [isDark]);

  useEffect(() => {
    if (preference) return;
    const media = window.matchMedia(SYSTEM_DARK);
    function syncSystemTheme() {
      setSystemDark(media.matches);
    }
    media.addEventListener("change", syncSystemTheme);
    syncSystemTheme();
    return () => media.removeEventListener("change", syncSystemTheme);
  }, [preference]);

  useEffect(() => {
    function syncPreference(event: StorageEvent) {
      if (event.key === THEME_KEY || event.key === null) setPreference(readTheme());
    }
    window.addEventListener("storage", syncPreference);
    return () => window.removeEventListener("storage", syncPreference);
  }, []);

  function toggleTheme() {
    const next = isDark ? "light" : "dark";
    setPreference(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // The selected theme still applies in this session.
    }
  }

  return <ThemeContext.Provider value={{ isDark, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function ThemeToggle() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeToggle requires ThemeProvider.");
  const { isDark, toggleTheme } = theme;
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Donkere modus"
      aria-pressed={isDark}
      title={isDark ? "Lichte modus inschakelen" : "Donkere modus inschakelen"}
      onClick={toggleTheme}
    >
      <Icon glyph={isDark ? Sun : Moon} size="button" />
    </button>
  );
}
