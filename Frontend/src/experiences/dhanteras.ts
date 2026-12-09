import type { Experience } from "./types";

/** Dhanteras (two days before Diwali): the most auspicious day to buy gold. Coins, diyas, gold-on-maroon. */
const dhanteras: Experience = {
  mode: "dhanteras",
  greeting: { text: "শুভ ধনতেরাস", lang: "bn", script: "bengali", translation: "Shubho Dhanteras · Bring home Lakshmi this year" },
  hero: {
    image: "/experiences/dhanteras/hero.jpg",
    focus: "50% 25%",
    eyebrow: "Dhanteras",
    title: "The most auspicious day to buy gold",
    subtitle: "Gold coins, bangles and family heirlooms in the making — blessed for prosperity all year.",
    cta: { label: "Shop Dhanteras gold", to: "/products?search=gold" },
    secondary: { label: "Reserve in store", to: "/contact" },
  },
  palette: { band: "#5c0a0a", bandText: "#f5c84c", accent: "#e8b630", deep: "#2a0505" },
  decor: "diya-row",
  border: "gold-line",
  particles: ["coin", "diya-spark"],
  cardsHeading: { eyebrow: "ধনতেরাসের সোনা", title: "Gold for Dhanteras" },
  cards: [
    { title: "Bridal Gold", subtitle: "Start the trousseau on the luckiest day", image: "/experiences/dhanteras/c1.jpg", focus: "50% 64%", zoom: 1.45, to: "/products?search=gold" },
    { title: "Heirloom Necklaces", subtitle: "Gold that passes from Ma to meye", image: "/experiences/dhanteras/c2.jpg", focus: "50% 54%", zoom: 1.5, to: "/products?search=necklace" },
    { title: "Lakshmi's Bangles", subtitle: "A pair for every woman of the house", image: "/experiences/dhanteras/c3.jpg", focus: "50% 50%", zoom: 1, to: "/products?search=bangles" },
  ],
  ribbon: "শুভ ধনতেরাস · Book your gold in advance at today's rate",
  collections: {
    title: "ধনতেরাসের সোনা · Dhanteras Gold",
    subtitle: "Gold bought today is said to bring prosperity all year.",
    items: [
      { title: "Temple Gold", subtitle: "Rich, heavy gold for the day", image: "/experiences/dhanteras/k1.jpg", focus: "50% 54%", zoom: 1.5, search: "gold" },
      { title: "Bangles", subtitle: "A pair for every woman of the house", image: "/experiences/dhanteras/k2.jpg", focus: "50% 50%", zoom: 1, search: "bangles" },
      { title: "Heirloom Necklaces", subtitle: "Pieces to pass down", image: "/experiences/dhanteras/k3.jpg", focus: "50% 54%", zoom: 1.5, search: "necklace" },
      { title: "Bridal Gold", subtitle: "Start the wedding trousseau", image: "/experiences/dhanteras/k4.jpg", focus: "50% 50%", zoom: 1, search: "bridal" },
    ],
  },
  picks: { title: "Dhanteras Favourites", subtitle: "What families buy first on Dhanteras.", search: "gold", tags: ["Dhanteras Pick", "Most Loved", "Heirloom", "Trending"] },
};

export default dhanteras;
