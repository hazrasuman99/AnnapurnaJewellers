import { Link } from "react-router-dom";
import type { Experience, Crop } from "../../experiences/types";

/** object-position + scale around the same point, so the zoom lands on the jewellery. */
export function cropStyle(c: Crop): React.CSSProperties {
  const focus = c.focus ?? "50% 45%";
  return { objectPosition: focus, transformOrigin: focus, ["--zoom" as string]: c.zoom ?? 1.3 };
}

/** Festival-picked collections: swipe row on phones, three-up grid on larger screens. */
export default function FestiveCards({ exp }: { exp: Experience }) {
  const { palette, cardsHeading, greeting } = exp;
  return (
    <section className="py-12 md:py-20" style={{ background: `linear-gradient(180deg, ${palette.band}0d, transparent)` }}>
      <div className="max-w-6xl mx-auto px-5">
        <div className="text-center mb-8 md:mb-12">
          <p className={`text-base md:text-lg ${greeting.script === "bengali" ? "font-bengali" : ""}`} style={{ color: palette.band }} lang={greeting.lang}>
            {cardsHeading.eyebrow}
          </p>
          <h2 className="mt-1 text-2xl md:text-4xl font-serif font-semibold text-[color:var(--text-primary)]">{cardsHeading.title}</h2>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-5 px-5 md:mx-0 md:px-0 pb-2">
          {exp.cards.map((c) => (
            <Link
              key={c.title}
              to={c.to}
              className="no-underline group relative shrink-0 w-[78%] sm:w-[48%] md:w-auto snap-start overflow-hidden rounded-2xl shadow-lg"
              style={{ outline: `2px solid ${palette.accent}`, outlineOffset: "-8px" }}
            >
              <div className="aspect-[4/5] w-full overflow-hidden">
                {/* Cropped in on the jewellery; hover zooms a little further */}
                <img
                  src={c.image}
                  alt=""
                  loading="lazy"
                  className="festive-crop h-full w-full object-cover"
                  style={cropStyle(c)}
                />
              </div>
              <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 40%, ${palette.deep}e6 100%)` }} />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="text-xl font-serif font-semibold" style={{ color: palette.bandText }}>{c.title}</h3>
                <p className="mt-1 text-sm text-white/85">{c.subtitle}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-white">Explore →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
