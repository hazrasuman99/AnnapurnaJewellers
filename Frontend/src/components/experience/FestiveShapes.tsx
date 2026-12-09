import type { ParticleKind } from "../../experiences/types";

/** Small hand-drawn SVG motifs used by particles, torans and borders. */
export function Shape({ kind, size = 22 }: { kind: ParticleKind; size?: number }) {
  switch (kind) {
    case "shiuli": // night-jasmine: white petals, orange stem/centre
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="12" cy="6" rx="3.2" ry="5.5" fill="#fffaf0" stroke="#f3e6cf" strokeWidth=".4" transform={`rotate(${r} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="2.6" fill="#f08a00" />
        </svg>
      );
    case "marigold":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((r) => (
            <ellipse key={r} cx="12" cy="5" rx="2.6" ry="4.6" fill="#f59e0b" transform={`rotate(${r} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="5.2" fill="#fbbf24" />
          <circle cx="12" cy="12" r="2.4" fill="#d97706" />
        </svg>
      );
    case "mango-leaf":
      return (
        <svg width={size} height={size * 1.6} viewBox="0 0 20 32" aria-hidden="true">
          <path d="M10 1 C18 8 18 22 10 31 C2 22 2 8 10 1Z" fill="#3f7d20" />
          <path d="M10 3 L10 29" stroke="#a7d27b" strokeWidth="1" />
        </svg>
      );
    case "coin":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#e8b630" stroke="#a87b0f" strokeWidth="1.5" />
          <text x="12" y="16" textAnchor="middle" fontSize="10" fill="#7a5508" fontWeight="700">₹</text>
        </svg>
      );
    case "snow":
      return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#fff" opacity=".9" /></svg>;
    case "rain":
      return <svg width={size / 3} height={size} viewBox="0 0 6 24" aria-hidden="true"><rect x="2" y="0" width="2" height="20" rx="1" fill="#9cc7e6" /></svg>;
    case "confetti": {
      const colors = ["#f5c84c", "#ffffff", "#e11d48", "#60a5fa", "#a78bfa"];
      const c = colors[size % colors.length];
      return <svg width={size / 2} height={size} viewBox="0 0 6 12" aria-hidden="true"><rect width="6" height="12" rx="1" fill={c} /></svg>;
    }
    case "mango":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 14 C5 7 11 4 16 6 C21 8 21 16 15 19 C10 22 5 19 5 14Z" fill="#f4a51c" />
          <path d="M16 6 C17 3 20 2 22 3 C20 5 18 6 16 6Z" fill="#3f7d20" />
        </svg>
      );
    case "diya-spark":
      return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10Z" fill="#ffd166" /></svg>;
  }
}

/** Mango leaves and marigolds hanging from a string, swaying (toran over the door). */
export function Toran({ variant, color = "#d4a017" }: { variant: "toran-mango" | "toran-marigold" | "fairy-lights" | "diya-row" | "none"; color?: string }) {
  if (variant === "none") return null;
  if (variant === "fairy-lights") return <FairyLights />;
  if (variant === "diya-row") return <DiyaRow />;
  const drops = Array.from({ length: 24 });
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-16 md:h-20 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-x-0 top-0 w-full h-4" preserveAspectRatio="none" viewBox="0 0 100 4">
        <path d="M0 1 Q 25 4 50 1 T 100 1" stroke={color} strokeWidth=".6" fill="none" />
      </svg>
      <div className="flex justify-between px-1">
        {drops.map((_, i) => (
          <div key={i} className="toran-drop flex flex-col items-center" style={{ animationDelay: `${(i % 6) * 0.25}s` }}>
            <span className="block w-px h-2 md:h-3" style={{ background: color }} />
            {variant === "toran-mango" && i % 2 === 0 ? <Shape kind="mango-leaf" size={13} /> : <Shape kind="marigold" size={16} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Warm string lights that twinkle (Diwali, New Year, Winter). */
function FairyLights() {
  const bulbs = Array.from({ length: 28 });
  const colors = ["#ffd166", "#ff8fab", "#9bf6ff", "#fdffb6", "#ffadad"];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-12 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-x-0 top-0 w-full h-5" preserveAspectRatio="none" viewBox="0 0 100 5">
        <path d="M0 1 Q 12.5 5 25 1 T 50 1 T 75 1 T 100 1" stroke="#2b2b2b" strokeWidth=".35" fill="none" />
      </svg>
      <div className="flex justify-between px-2 pt-1">
        {bulbs.map((_, i) => (
          <span
            key={i}
            className="festive-twinkle block h-2.5 w-2 rounded-full"
            style={{
              background: colors[i % colors.length],
              boxShadow: `0 0 10px 3px ${colors[i % colors.length]}`,
              marginTop: `${Math.abs(Math.sin((i / 28) * Math.PI * 4)) * 12}px`,
              animationDelay: `${(i % 7) * 0.3}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** A row of lit clay diyas along the top edge, flames flickering (Diwali, Kali Pujo, Dhanteras). */
function DiyaRow() {
  const diyas = Array.from({ length: 12 });
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1 z-[2] flex justify-between px-3" aria-hidden="true">
      {diyas.map((_, i) => (
        <svg key={i} width="30" height="30" viewBox="0 0 30 30" className={i % 2 ? "hidden md:block" : ""}>
          <ellipse className="festive-flicker" style={{ animationDelay: `${(i % 5) * 0.2}s`, transformOrigin: "15px 14px" }} cx="15" cy="9" rx="3.2" ry="6" fill="#ffb703" />
          <ellipse cx="15" cy="10" rx="1.4" ry="3" fill="#fff3b0" />
          <path d="M4 16 Q15 28 26 16 Z" fill="#b5521b" />
          <path d="M4 16 Q15 20 26 16" stroke="#e98a3a" strokeWidth="1.4" fill="none" />
        </svg>
      ))}
    </div>
  );
}

/** Repeating border band: white alpona motifs on red, or a lal-paar (red border) saree edge in gold. */
export function FestiveBorder({ variant, band, accent }: { variant: "alpona" | "lal-paar" | "rangoli" | "gold-line"; band: string; accent: string }) {
  const id = `fb-${variant}`;
  return (
    <svg className="block w-full h-6 md:h-8" aria-hidden="true">
      <defs>
        {variant === "alpona" ? (
          <pattern id={id} width="44" height="32" patternUnits="userSpaceOnUse">
            <rect width="44" height="32" fill={band} />
            <path d="M22 6 C28 12 28 20 22 26 C16 20 16 12 22 6Z" fill="#fffaf0" />
            <circle cx="22" cy="16" r="2.2" fill={band} />
            <circle cx="4" cy="16" r="2" fill="#fffaf0" />
            <circle cx="40" cy="16" r="2" fill="#fffaf0" />
            <circle cx="11" cy="9" r="1.2" fill="#fffaf0" />
            <circle cx="11" cy="23" r="1.2" fill="#fffaf0" />
            <circle cx="33" cy="9" r="1.2" fill="#fffaf0" />
            <circle cx="33" cy="23" r="1.2" fill="#fffaf0" />
          </pattern>
        ) : variant === "rangoli" ? (
          <pattern id={id} width="40" height="32" patternUnits="userSpaceOnUse">
            <rect width="40" height="32" fill={band} />
            {[0, 45, 90, 135].map((r) => (
              <ellipse key={r} cx="20" cy="16" rx="3" ry="11" fill={r % 90 ? "#f59e0b" : "#ec4899"} opacity=".9" transform={`rotate(${r} 20 16)`} />
            ))}
            <circle cx="20" cy="16" r="3.4" fill={accent} />
            <circle cx="0" cy="16" r="2" fill="#fde68a" />
            <circle cx="40" cy="16" r="2" fill="#fde68a" />
          </pattern>
        ) : variant === "gold-line" ? (
          <pattern id={id} width="24" height="32" patternUnits="userSpaceOnUse">
            <rect width="24" height="32" fill={band} />
            <rect y="14" width="24" height="1.2" fill={accent} />
            <rect y="17" width="24" height=".6" fill={accent} opacity=".6" />
            <path d="M12 10 L15 15.5 L12 21 L9 15.5Z" fill={accent} />
          </pattern>
        ) : (
          <pattern id={id} width="28" height="32" patternUnits="userSpaceOnUse">
            <rect width="28" height="32" fill={band} />
            <rect y="3" width="28" height="1.5" fill={accent} />
            <rect y="27.5" width="28" height="1.5" fill={accent} />
            <path d="M14 9 L20 16 L14 23 L8 16Z" fill="none" stroke={accent} strokeWidth="1.4" />
            <circle cx="14" cy="16" r="1.6" fill={accent} />
            <circle cx="0" cy="16" r="1.3" fill={accent} />
            <circle cx="28" cy="16" r="1.3" fill={accent} />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
