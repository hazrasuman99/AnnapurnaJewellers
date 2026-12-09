import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { EXPERIENCE_MODES, DEFAULT_EXPERIENCE, isExperienceMode, type ExperienceMode } from "../design/themes";
import { getSiteExperience } from "../api/site";

// Re-exported so existing imports keep working; the list lives in design/themes.ts.
export { EXPERIENCE_MODES };
export type { ExperienceMode };

interface ExperienceContextType {
  mode: ExperienceMode;
  /** True when ?experience=… is previewing a theme in this browser only. */
  previewing: boolean;
}

const PREVIEW_KEY = "aj_experience_preview";
const LAST_LIVE_KEY = "aj_experience_last";

/** ?experience=pujo previews a theme in this tab (kept while browsing); ?experience=off clears it. */
function readPreview(): ExperienceMode | null {
  const q = new URLSearchParams(window.location.search).get("experience");
  if (q === "off" || q === "live") { sessionStorage.removeItem(PREVIEW_KEY); return null; }
  if (q && isExperienceMode(q)) { sessionStorage.setItem(PREVIEW_KEY, q); return q; }
  const saved = sessionStorage.getItem(PREVIEW_KEY);
  return saved && isExperienceMode(saved) ? saved : null;
}

/* ---------------- CONTEXT ---------------- */

const ExperienceContext = createContext<ExperienceContextType | undefined>(
  undefined,
);
/* ---------------- PROVIDER ---------------- */

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [preview] = useState<ExperienceMode | null>(readPreview);
  // Start from the last theme this browser saw, so a festival page doesn't flash the everyday hero first
  const [liveMode, setLiveMode] = useState<ExperienceMode>(() => {
    const last = localStorage.getItem(LAST_LIVE_KEY);
    return last && isExperienceMode(last) ? last : DEFAULT_EXPERIENCE;
  });
  const setMode = (m: ExperienceMode) => { localStorage.setItem(LAST_LIVE_KEY, m); setLiveMode(m); };
  const mode = preview ?? liveMode;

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
    <ExperienceContext.Provider value={{ mode, previewing: !!preview }}>
      {children}
      {preview && (
        <a
          href="?experience=off"
          className="fixed right-3 top-[calc(var(--topbar-h)+var(--safe-top)+34px)] md:top-auto md:bottom-4 z-toast rounded-full bg-black/80 text-white text-xs px-3 py-2 no-underline"
        >
          Preview: {EXPERIENCE_MODES.find((m) => m.value === preview)?.label.split(" (")[0]} ✕
        </a>
      )}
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
