import type { ExperienceMode } from "../design/themes";

/** Falling/floating decorations drawn in code (no image downloads). */
export type ParticleKind = "shiuli" | "marigold" | "mango-leaf" | "diya-spark" | "coin" | "snow" | "rain" | "confetti" | "mango";

/** How a photo is cropped in a card: zoom 1.4 = 40% closer, focus = the point to zoom on (usually the jewellery). */
export interface Crop {
  focus?: string;
  zoom?: number;
}

export interface FestiveCard extends Crop {
  title: string;
  subtitle: string;
  image: string;
  to: string;
}

/**
 * Everything one festival changes on the site. Add a festival = add one file in src/experiences
 * and register it in index.ts. Components never hard-code festival content.
 */
export interface Experience {
  mode: ExperienceMode;
  /** Large greeting in the festival's own language/script. */
  greeting: { text: string; lang: string; script?: "bengali" | "latin"; translation: string };
  hero: {
    image: string;
    /** focal point for object-position on narrow screens, e.g. "50% 30%" */
    focus?: string;
    /** Extra photos the arch cross-fades through; defaults to the hero photo plus the card photos. */
    slides?: string[];
    /** Optional silent loop for the arch; if omitted, hero.mp4 next to the hero photo is used when present. */
    video?: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: { label: string; to: string };
    secondary?: { label: string; to: string };
  };
  /** Colours of the greeting band and festive accents (independent of the page palette). */
  palette: { band: string; bandText: string; accent: string; deep: string };
  /** Decorative frame across the top of the hero. */
  decor: "toran-mango" | "toran-marigold" | "fairy-lights" | "diya-row" | "none";
  /** Border pattern under the greeting band. */
  border: "alpona" | "lal-paar" | "rangoli" | "gold-line";
  particles: ParticleKind[];
  cardsHeading: { eyebrow: string; title: string };
  cards: FestiveCard[];
  /** Short ribbon over the top of the page, e.g. an offer. */
  ribbon?: string;
  /** Replaces "Explore Our Collections" while the festival is live. */
  collections: {
    title: string;
    subtitle: string;
    items: ({ title: string; subtitle: string; image: string; search: string } & Crop)[];
  };
  /** Replaces "Popular Picks": products matching `search` first, topped up with the newest. */
  picks: { title: string; subtitle: string; search: string; tags: string[] };
}
