"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "visa-explorer-theme";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

function readStoredOverride(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function syncColorSchemeMeta(override: Theme | null) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = override ?? "light dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");

  const applyTheme = useCallback((override: Theme | null) => {
    const resolved = override ?? getSystemTheme();
    syncColorSchemeMeta(override);
    document.documentElement.classList.toggle("dark", resolved === "dark");
    setThemeState(resolved);
  }, []);

  useEffect(() => {
    applyTheme(readStoredOverride());

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      // Only follow OS changes when no explicit override is pinned.
      if (!readStoredOverride()) {
        applyTheme(null);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const next =
          event.newValue === "dark" || event.newValue === "light"
            ? event.newValue
            : null;
        applyTheme(next);
      }
    };

    mql.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      mql.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [applyTheme]);

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      applyTheme(next);
    },
    [applyTheme]
  );

  const toggleTheme = useCallback(() => {
    const target: Theme = theme === "dark" ? "light" : "dark";
    const systemTheme = getSystemTheme();
    if (target === systemTheme) {
      // Reverting to the current OS preference unpins the override.
      try {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      applyTheme(null);
    } else {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, target);
      } catch {
        // ignore storage errors
      }
      applyTheme(target);
    }
  }, [theme, applyTheme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
