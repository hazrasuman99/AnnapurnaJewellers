import type { Experience } from "./types";

/** Bijoya Dashami: Ma's farewell, sindoor khela, Bijoya greetings. Rose-red and gold. */
const dussehra: Experience = {
  mode: "dussehra",
  greeting: { text: "শুভ বিজয়া", lang: "bn", script: "bengali", translation: "Shubho Bijoya" },
  hero: {
    image: "/experiences/dussehra/hero.jpg",
    focus: "50% 25%",
    eyebrow: "Bijoya Dashami",
    title: "Ashchhe bochhor abar hobe — Ma comes again next year",
    subtitle: "Sindoor khela, Bijoya visits and sweets: gold and conch-white for the last day of Pujo.",
    cta: { label: "Shop Bijoya gifts", to: "/products?search=bangles" },
    secondary: { label: "Visit the store", to: "/contact" },
  },
  palette: { band: "#9f1239", bandText: "#fde68a", accent: "#f59e0b", deep: "#4c0519" },
  decor: "toran-marigold",
  border: "lal-paar",
  particles: ["marigold", "shiuli"],
  cardsHeading: { eyebrow: "আসছে বছর আবার হবে", title: "For Bijoya visits" },
  cards: [
    { title: "Sindoor Khela", subtitle: "Lal-paar and gold for Dashami morning", image: "/experiences/dussehra/c1.jpg", focus: "40% 64%", zoom: 1.35, to: "/products?search=set" },
    { title: "Boron", subtitle: "Silver for the boron thala", image: "/experiences/dussehra/c2.jpg", focus: "40% 69%", zoom: 1.4, to: "/products?search=silver" },
    { title: "Shakha-Pola", subtitle: "Red-and-white bangles, gold-capped", image: "/experiences/dussehra/c3.jpg", focus: "55% 69%", zoom: 1.35, to: "/products?search=bangles" },
  ],
  ribbon: "শুভ বিজয়া · Bijoya gifting ideas in store",
  collections: {
    title: "বিজয়ার সংগ্রহ · For Bijoya",
    subtitle: "Sindoor khela, boron and Bijoya visits.",
    items: [
      { title: "Sindoor Khela Sets", subtitle: "Red and gold for the last morning", image: "/experiences/dussehra/k1.jpg", focus: "50% 50%", zoom: 1, search: "set" },
      { title: "Boron Thala", subtitle: "Silver for Ma's farewell", image: "/experiences/dussehra/k2.jpg", focus: "55% 69%", zoom: 1.4, search: "silver" },
      { title: "Shakha-Pola", subtitle: "Bangles for every wrist", image: "/experiences/dussehra/k3.jpg", focus: "50% 64%", zoom: 1.45, search: "bangles" },
      { title: "Bijoya Visits", subtitle: "Light gold for evening visits", image: "/experiences/dussehra/k4.jpg", focus: "50% 62%", zoom: 1.5, search: "earrings" },
    ],
  },
  picks: { title: "Bijoya Favourites", subtitle: "Gifts for the Bijoya rounds and pronam.", search: "bangles", tags: ["Sindoor Khela Pick", "Bijoya Gift", "Most Loved", "Trending"] },
};

export default dussehra;
