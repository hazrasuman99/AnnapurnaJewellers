import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Experience } from "../../experiences/types";
import FestiveParticles from "./FestiveParticles";
import { FestiveBorder, Toran } from "./FestiveShapes";
import { cropStyle } from "./FestiveCards";

/** A faint repeating motif for the backdrop (lotus and dots), drawn in the festival's gold. */
function motif(color: string) {
  const c = encodeURIComponent(color);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><g fill='none' stroke='${c}' stroke-width='1'><path d='M32 18c4 6 4 12 0 16c-4-4-4-10 0-16z'/><path d='M32 34c-7-1-11-5-12-10c6 0 10 4 12 10zM32 34c7-1 11-5 12-10c-6 0-10 4-12 10z'/></g><g fill='${c}'><circle cx='0' cy='0' r='1.6'/><circle cx='64' cy='0' r='1.6'/><circle cx='0' cy='64' r='1.6'/><circle cx='64' cy='64' r='1.6'/><circle cx='32' cy='50' r='1.2'/></g></svg>`;
  return `url("data:image/svg+xml,${svg}")`;
}

/** Gold corner flourish (paisley curl); rotated for each corner. */
function Corner({ color, className }: { color: string; className: string }) {
  return (
    <svg className={`pointer-events-none absolute w-20 h-20 md:w-32 md:h-32 opacity-70 ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke={color} strokeWidth="1.6">
        <path d="M4 4 H60 M4 4 V60" />
        <path d="M10 10 H44 M10 10 V44" strokeWidth=".8" />
        <path d="M18 18 C40 18 48 30 40 40 C32 48 22 40 28 32 C32 27 38 30 36 34" />
      </g>
      <circle cx="4" cy="4" r="3.5" fill={color} />
      <circle cx="60" cy="4" r="2" fill={color} />
      <circle cx="4" cy="60" r="2" fill={color} />
    </svg>
  );
}

/** Ornamental divider under the greeting: line, diamond, lotus, diamond, line. */
function Divider({ color }: { color: string }) {
  return (
    <svg className="mx-auto md:mx-0 mt-3 h-5 w-56" viewBox="0 0 224 20" aria-hidden="true">
      <path d="M0 10 H84 M140 10 H224" stroke={color} strokeWidth="1" />
      <path d="M84 10 l5 -4 l5 4 l-5 4z M130 10 l5 -4 l5 4 l-5 4z" fill={color} />
      <path d="M112 2 c5 5 5 11 0 15 c-5 -4 -5 -10 0 -15z M112 17 c-8 0 -12 -4 -14 -8 c7 0 11 3 14 8z M112 17 c8 0 12 -4 14 -8 c-7 0 -11 3 -14 8z" fill={color} />
    </svg>
  );
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const saveData = () => typeof navigator !== "undefined" && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** The festival's clip: hero.video if given, else hero.mp4 beside the hero photo. Skipped for reduced motion and data saver. */
function heroVideo(exp: Experience) {
  if (reducedMotion() || saveData()) return null;
  return exp.hero.video ?? exp.hero.image.replace(/[^/]+$/, "hero.mp4");
}

/** What fills the arch: a looping video when the festival has one, otherwise a slow cross-fading slideshow. */
function ArchMedia({ exp }: { exp: Experience }) {
  const { hero } = exp;
  const slides = (hero.slides ?? [hero.image, ...exp.cards.map((c) => c.image)]).slice(0, 4);
  const video = heroVideo(exp);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [video]);
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState(-1);
  const [loaded, setLoaded] = useState(1); // only the first photo loads up front

  useEffect(() => {
    setActive(0);
    setPrev(-1);
    setLoaded(1);
    if (slides.length < 2 || reducedMotion()) return;
    const warm = window.setTimeout(() => setLoaded(slides.length), 1500);
    const tick = window.setInterval(() => setActive((i) => { setPrev(i); return (i + 1) % slides.length; }), 6000);
    return () => { window.clearTimeout(warm); window.clearInterval(tick); };
  }, [exp.mode, slides.length]);

  return (
    <>
      {slides.map((src, i) =>
        i < loaded ? (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ${i === active ? "festive-slide opacity-100 z-[1]" : i === prev ? "festive-slide-out opacity-0" : "opacity-0"}`}
            style={{ objectPosition: i === 0 ? hero.focus ?? "50% 30%" : "50% 30%" }}
            {...(i === 0 ? { fetchpriority: "high" } : { loading: "lazy" as const })}
          />
        ) : null,
      )}
      {video && (
        <video
          key={video}
          className={`absolute inset-0 z-[2] h-full w-full object-cover transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"}`}
          onPlaying={() => setPlaying(true)}
          onError={() => setPlaying(false)}
          src={video}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      )}
    </>
  );
}

/** Home-page hero for a festival: patterned backdrop, arched photo frame, shimmering greeting, toran and falling flowers. */
export default function FestiveHero({ exp }: { exp: Experience }) {
  const { hero, greeting, palette } = exp;
  const bengali = greeting.script === "bengali";
  const inset = exp.cards[0];

  return (
    <section aria-label={greeting.translation}>
      {exp.ribbon && (
        <p
          className={`text-center text-xs md:text-sm py-1.5 px-3 font-medium tracking-wide ${bengali ? "font-bengali" : ""}`}
          style={{ background: palette.deep, color: palette.bandText }}
        >
          {exp.ribbon}
        </p>
      )}

      <div
        className="relative isolate overflow-hidden"
        style={{
          backgroundColor: palette.deep,
          backgroundImage: `radial-gradient(ellipse at 70% 40%, ${palette.band} 0%, ${palette.band}00 60%), radial-gradient(ellipse at 10% 90%, ${palette.band}cc 0%, ${palette.band}00 50%)`,
        }}
      >
        {/* motif layer */}
        <div className="absolute inset-0 -z-10 opacity-[.12]" style={{ backgroundImage: motif(palette.accent), backgroundSize: "64px 64px" }} aria-hidden="true" />
        <Toran variant={exp.decor} color={palette.accent} />
        <FestiveParticles kinds={exp.particles} />
        <Corner color={palette.accent} className="left-2 bottom-2 -rotate-90" />
        <Corner color={palette.accent} className="right-2 bottom-2 rotate-180" />

        <div className="relative z-[3] mx-auto max-w-6xl px-5 pt-12 pb-10 md:pt-20 md:pb-20 grid md:grid-cols-[1.05fr_.95fr] gap-8 md:gap-12 items-center">
          {/* Photo in a temple-arch frame */}
          <div className="festive-rise relative mx-auto w-[56%] max-w-[230px] md:max-w-[420px] md:w-full md:order-2">
            {/* slow-turning mandala behind the arch */}
            <svg className="festive-spin absolute -inset-[14%] -z-10 w-[128%] h-[128%] opacity-40" viewBox="0 0 200 200" aria-hidden="true">
              <g fill="none" stroke={palette.accent} strokeWidth=".7">
                {Array.from({ length: 24 }).map((_, i) => (
                  <ellipse key={i} cx="100" cy="52" rx="9" ry="44" transform={`rotate(${i * 15} 100 100)`} />
                ))}
                <circle cx="100" cy="100" r="96" />
                <circle cx="100" cy="100" r="90" strokeDasharray="2 4" />
              </g>
            </svg>
            <div
              className="relative aspect-[3/4] overflow-hidden"
              style={{
                borderRadius: "999px 999px 18px 18px",
                border: `3px solid ${palette.accent}`,
                boxShadow: `0 0 0 6px ${palette.deep}, 0 0 0 7px ${palette.accent}, 0 30px 60px -20px #000c`,
              }}
            >
              <ArchMedia exp={exp} />
              <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 60%, ${palette.deep}88)` }} />
            </div>
            {/* round close-up of the jewellery, overlapping the arch */}
            {inset && (
              <div
                className="absolute -bottom-5 -left-6 md:-left-10 w-20 h-20 md:w-32 md:h-32 rounded-full overflow-hidden"
                style={{ border: `3px solid ${palette.accent}`, boxShadow: `0 0 0 5px ${palette.deep}, 0 12px 30px -8px #000c` }}
              >
                <img src={inset.image} alt="" className="festive-crop h-full w-full object-cover" style={cropStyle({ focus: inset.focus, zoom: (inset.zoom ?? 1.3) + 0.4 })} />
              </div>
            )}
          </div>

          {/* Words */}
          <div className="text-center md:text-left md:order-1">
            <p className="festive-rise text-[11px] md:text-sm uppercase tracking-[0.35em]" style={{ color: palette.bandText }}>
              {hero.eyebrow}
            </p>

            <h1
              lang={greeting.lang}
              className={`festive-rise festive-shimmer mt-3 text-[2.75rem] sm:text-6xl md:text-7xl lg:text-8xl font-extrabold leading-[1.15] pb-1 ${bengali ? "font-bengali" : "font-serif"}`}
              style={{
                animationDelay: ".1s",
                backgroundImage: `linear-gradient(100deg, ${palette.bandText} 20%, #fffbea 40%, ${palette.accent} 55%, ${palette.bandText} 75%)`,
              }}
            >
              {greeting.text}
            </h1>
            <Divider color={palette.accent} />
            <p className="mt-2 text-xs md:text-sm tracking-[0.2em] uppercase text-white/75">{greeting.translation}</p>

            <h2 className="festive-rise mt-6 max-w-xl mx-auto md:mx-0 text-2xl md:text-4xl font-serif font-semibold text-white leading-snug" style={{ animationDelay: ".2s" }}>
              {hero.title}
            </h2>
            <p className="festive-rise mt-3 max-w-lg mx-auto md:mx-0 text-sm md:text-lg text-white/80" style={{ animationDelay: ".3s" }}>
              {hero.subtitle}
            </p>

            <div className="festive-rise mt-8 flex flex-col sm:flex-row gap-3 justify-center md:justify-start" style={{ animationDelay: ".4s" }}>
              <Link
                to={hero.cta.to}
                className="no-underline inline-flex items-center justify-center min-h-[48px] rounded-full px-8 font-semibold shadow-lg"
                style={{ background: `linear-gradient(180deg, ${palette.bandText}, ${palette.accent})`, color: palette.deep }}
              >
                {hero.cta.label}
              </Link>
              {hero.secondary && (
                <Link
                  to={hero.secondary.to}
                  className="no-underline inline-flex items-center justify-center min-h-[48px] rounded-full px-8 font-semibold border text-white backdrop-blur-sm"
                  style={{ borderColor: palette.accent, background: "#ffffff10" }}
                >
                  {hero.secondary.label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <FestiveBorder variant={exp.border} band={palette.band} accent={palette.accent} />
    </section>
  );
}
