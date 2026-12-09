import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { EXPERIENCE_MODES, DEFAULT_EXPERIENCE, type ExperienceMode } from "../design/themes";
import { getSiteExperience } from "../api/site";

// Re-exported so existing imports keep working; the list lives in design/themes.ts.
export { EXPERIENCE_MODES };
export type { ExperienceMode };

interface ExperienceContextType {
  mode: ExperienceMode;
}

/* ---------------- CONTEXT ---------------- */

const ExperienceContext = createContext<ExperienceContextType | undefined>(
  undefined,
);
/* ---------------- PROVIDER ---------------- */

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ExperienceMode>(DEFAULT_EXPERIENCE);

  /* ---------------- FETCH FROM BACKEND (READ-ONLY) ---------------- */
  useEffect(() => {
    let cancelled = false;

    getSiteExperience().then((m) => {
      if (!cancelled) setMode(m);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------------- APPLY TO <html> ---------------- */
  useEffect(() => {
    document.documentElement.setAttribute("data-experience", mode);

    // Phone browser bar / installed-app status bar follows the theme
    const color = EXPERIENCE_MODES.find((m) => m.value === mode)?.themeColor;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    if (color) meta.content = color;
  }, [mode]);

  return (
    <ExperienceContext.Provider value={{ mode }}>
      {children}
    </ExperienceContext.Provider>
  );
}

/* ---------------- HOOK ---------------- */

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error("useExperience must be used inside ExperienceProvider");
  }
  return ctx;
}
