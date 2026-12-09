import { useMemo } from "react";
import type { ParticleKind } from "../../experiences/types";
import { Shape } from "./FestiveShapes";

/**
 * Light falling decorations inside a positioned parent (the hero), never over the whole page.
 * Fewer on phones; hidden when the visitor prefers reduced motion (experience.css).
 */
export default function FestiveParticles({ kinds, count = 18 }: { kinds: ParticleKind[]; count?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        kind: kinds[i % kinds.length],
        straight: kinds[i % kinds.length] === "rain",
        left: (i * 97) % 100,
        size: 14 + ((i * 7) % 12),
        dur: kinds[i % kinds.length] === "rain" ? 1.6 + ((i * 7) % 10) / 10 : 9 + ((i * 13) % 9),
        delay: -((i * 5.3) % 14),
        drift: ((i % 2 ? 1 : -1) * (20 + ((i * 11) % 50))),
        spin: 180 + ((i * 37) % 360),
        phoneHidden: i % 2 === 1,
      })),
    [kinds, count],
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden="true">
      {items.map((p, i) => (
        <span
          key={i}
          className={`festive-particle ${p.phoneHidden ? "hidden md:block" : ""}`}
          style={{
            left: `${p.left}%`,
            ["--dur" as string]: `${p.dur}s`,
            ["--delay" as string]: `${p.delay}s`,
            ["--drift" as string]: `${p.drift}px`,
            ["--spin" as string]: p.straight ? "0deg" : `${p.spin}deg`,
            ...(p.straight ? { ["--drift" as string]: "-12px" } : {}),
            height: "100%",
          }}
        >
          <span style={p.straight ? { animation: "none" } : undefined}><Shape kind={p.kind} size={p.size} /></span>
        </span>
      ))}
    </div>
  );
}
