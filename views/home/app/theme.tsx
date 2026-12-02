import { useCallback, useEffect, useState } from "react";

// Mirrors constants/Colors.ts in the mobile app. The colour picker in the
// header switches between them, same as the app.
export const APP_THEMES = {
  light: { text: "#FFD9F0", background: "#1A4AFC" },
  olive: { text: "#FFFE49", background: "#5E6614" },
  pink: { text: "#071907", background: "#FF96FF" },
  ochre: { text: "#FBFFB3", background: "#B27524" },
  grey: { text: "#071907", background: "#D9D9D9" },
  dark: { text: "#CCFFD1", background: "#191708" },
} as const;

export type AppThemeName = keyof typeof APP_THEMES;

const STORAGE_KEY = "rw-app-theme";
export const THEME_NAMES = Object.keys(APP_THEMES) as AppThemeName[];

export function useAppTheme() {
  const [theme, setTheme] = useState<AppThemeName>("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as AppThemeName | null;
      if (saved && saved in APP_THEMES) setTheme(saved);
    } catch {
      // storage unavailable - stay on default
    }
  }, []);

  // Keep the page background in sync so overscroll doesn't flash white.
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = APP_THEMES[theme].background;
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, [theme]);

  // Expose the theme globally so shared components (archive player) match.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--rw-fg", APP_THEMES[theme].text);
    root.style.setProperty("--rw-bg", APP_THEMES[theme].background);
    return () => {
      root.style.removeProperty("--rw-fg");
      root.style.removeProperty("--rw-bg");
    };
  }, [theme]);

  const select = useCallback((next: AppThemeName) => {
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  return { theme, colors: APP_THEMES[theme], select };
}
