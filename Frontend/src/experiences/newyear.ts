import type { Experience } from "./types";

/** English New Year (31 Dec–1 Jan). Midnight navy and gold, fireworks confetti, fairy lights. */
const newyear: Experience = {
  mode: "newyear",
  greeting: { text: "Happy New Year", lang: "en", script: "latin", translation: "Here's to a golden year ahead" },
  hero: {
    image: "/experiences/newyear/hero.jpg",
    focus: "50% 20%",
    eyebrow: "1 January",
    title: "Start the year with something that lasts",
    subtitle: "A new year, a new piece of gold — for her, for Ma, for yourself.",
    cta: { label: "Shop New Year gifts", to: "/products?search=gold" },
    secondary: { label: "Diamonds", to: "/products?search=diamond" },
  },
  palette: { band: "#111827", bandText: "#f5c84c", accent: "#c9a227", deep: "#05070d" },
  decor: "fairy-lights",
  border: "gold-line",
  particles: ["shiuli", "diya-spark"],
  cardsHeading: { eyebrow: "New year, new sparkle", title: "Gifts to ring in the year" },
  cards: [
    { title: "Gifts for Her", subtitle: "Earrings and chains she'll wear all year", image: "/experiences/newyear/c1.jpg", focus: "45% 66%", zoom: 1.4, to: "/products?search=earrings" },
    { title: "A Ring to Begin", subtitle: "Rings for a new beginning", image: "/experiences/newyear/c2.jpg", focus: "45% 54%", zoom: 1.45, to: "/products?search=ring" },
    { title: "Layered Necklaces", subtitle: "A new piece for a new year", image: "/experiences/newyear/c3.jpg", focus: "50% 64%", zoom: 1.45, to: "/products?search=necklace" },
  ],
  ribbon: "Happy New Year · New-year gifting, wrapped free",
  collections: {
    title: "New Year, New Gold",
    subtitle: "Gifts to start the year — for her, for Ma, for yourself.",
    items: [
      { title: "Everyday Elegance", subtitle: "Light gold for every day of the year", image: "/experiences/newyear/k1.jpg", focus: "45% 54%", zoom: 1.45, search: "chain" },
      { title: "Gifts for Her", subtitle: "Earrings she'll wear all year", image: "/experiences/newyear/k2.jpg", focus: "50% 64%", zoom: 1.45, search: "earrings" },
      { title: "Rings", subtitle: "A new ring for a new year", image: "/experiences/newyear/k3.jpg", focus: "50% 59%", zoom: 1.45, search: "ring" },
      { title: "Fine Necklaces", subtitle: "A statement for the new year", image: "/experiences/newyear/k4.jpg", focus: "50% 50%", zoom: 1, search: "necklace" },
    ],
  },
  picks: { title: "New Year Favourites", subtitle: "Most-gifted pieces this season.", search: "ring", tags: ["New Year Gift", "Most Loved", "Trending", "Customer Pick"] },
};

export default newyear;
