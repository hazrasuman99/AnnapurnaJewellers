import type { Experience } from "./types";

/** Durga Pujo (Shashthi–Dashami, Sep/Oct). Deep red & gold, shiuli flowers, marigold toran. */
const pujo: Experience = {
  mode: "pujo",
  greeting: { text: "শুভ শারদীয়া", lang: "bn", script: "bengali", translation: "Shubho Sharodiya · Happy Durga Pujo" },
  hero: {
    image: "/experiences/pujo/hero.jpg",
    focus: "50% 30%",
    eyebrow: "Durga Pujo",
    title: "Ma ashchen — dress in gold for the five days",
    subtitle: "From Shashthi to Dashami: temple gold, bridal sets and everyday pieces for every pandal visit.",
    cta: { label: "Shop the Pujo collection", to: "/products?search=necklace" },
    secondary: { label: "Book a store visit", to: "/contact" },
  },
  palette: { band: "#8f0d12", bandText: "#f5c84c", accent: "#e0a526", deep: "#4a0508" },
  decor: "toran-marigold",
  border: "lal-paar",
  particles: ["shiuli", "marigold"],
  cardsHeading: { eyebrow: "পুজোর সাজ", title: "Pujo looks, Shashthi to Dashami" },
  cards: [
    { title: "Ashtami Necklaces", subtitle: "Statement gold for the morning anjali", image: "/experiences/pujo/c1.jpg", focus: "50% 64%", zoom: 1.45, to: "/products?search=necklace" },
    { title: "Sindoor & Gold", subtitle: "Bridal shine for the first Pujo after marriage", image: "/experiences/pujo/c2.jpg", focus: "50% 62%", zoom: 1.5, to: "/products?search=set" },
    { title: "Lal-Paar Look", subtitle: "Shakha-pola and jhumkas for the white-and-red saree", image: "/experiences/pujo/c3.jpg", focus: "45% 69%", zoom: 1.4, to: "/products?search=bangles" },
  ],
  ribbon: "শুভ শারদীয়া · Pujo special: free gift wrap on every order",
  collections: {
    title: "পুজোর সংগ্রহ · The Pujo Collection",
    subtitle: "Five days, five looks — from Shashthi's first pandal to Dashami's sindoor.",
    items: [
      { title: "Ashtami Gold", subtitle: "Heavy gold for Ashtami anjali", image: "/experiences/pujo/k1.jpg", focus: "50% 66%", zoom: 1.4, search: "necklace" },
      { title: "Pandal Hopping", subtitle: "Statement gold for the evenings", image: "/experiences/pujo/k2.jpg", focus: "50% 69%", zoom: 1.4, search: "necklace" },
      { title: "Jhumkas", subtitle: "From Shashthi to Dashami", image: "/experiences/pujo/k3.jpg", focus: "50% 50%", zoom: 1, search: "earrings" },
      { title: "Chandbali & Jhumko", subtitle: "Earrings that sway with the dhak", image: "/experiences/pujo/k4.jpg", focus: "50% 50%", zoom: 1, search: "earrings" },
    ],
  },
  picks: { title: "Pujo Favourites", subtitle: "What Kolkata is wearing to the pandals this year.", search: "necklace", tags: ["Pandal Favourite", "Ashtami Pick", "Trending this Pujo", "Dashami Pick"] },
};

export default pujo;
