import { Moon, Sun } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { Icon } from "./Icon";

type Theme = "light" | "dark";
const THEME_KEY = "fitphone.theme";
const SYSTEM_DARK = "(prefers-color-scheme: dark)";

function readTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Use the system preference when storage is unavailable.
  }
  return null;
}

export function ThemeToggle() {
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

  function toggleTheme() {
    const next = isDark ? "light" : "dark";
    setPreference(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // The selected theme still applies on the current page.
    }
  }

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
