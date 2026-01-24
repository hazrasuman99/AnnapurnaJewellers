import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

/* ---------------- TYPES ---------------- */

export type ExperienceMode = "default" | "festive" | "occasion" | "winter";

interface ExperienceContextType {
  mode: ExperienceMode;
}

/* ---------------- CONTEXT ---------------- */

const ExperienceContext = createContext<ExperienceContextType | undefined>(
  undefined,
);
const API_BASE = "http://localhost:5002";
/* ---------------- PROVIDER ---------------- */

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ExperienceMode>("default");

  /* ---------------- FETCH FROM BACKEND (READ-ONLY) ---------------- */
  useEffect(() => {
    let cancelled = false;

    fetch(`${API_BASE}/api/site/experience`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load experience");
        return res.json();
      })
      .then((data) => {
        if (!cancelled && data?.mode) {
          setMode(data.mode as ExperienceMode);
        }
      })
      .catch((err) => {
        console.warn("Experience mode fallback → default", err);
        if (!cancelled) setMode("default");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------------- APPLY TO <html> ---------------- */
  useEffect(() => {
    document.documentElement.setAttribute("data-experience", mode);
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
