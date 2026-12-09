import type { Experience } from "./types";

/** Poila Boishakh — Bengali New Year (mid-April). Red-white-gold with mango-leaf toran and alpona. */
const baisakh: Experience = {
  mode: "baisakh",
  greeting: { text: "শুভ নববর্ষ", lang: "bn", script: "bengali", translation: "Shubho Noboborsho · Happy Bengali New Year" },
  hero: {
    image: "/experiences/baisakh/hero.jpg",
    focus: "70% 35%",
    eyebrow: "Poila Boishakh 1434",
    title: "Begin the new year with something golden",
    subtitle: "Halkhata blessings, new beginnings and gold that stays in the family — our Boishakh collection is here.",
    cta: { label: "Shop the Boishakh edit", to: "/products?search=gold" },
    secondary: { label: "Visit the store", to: "/contact" },
  },
  palette: { band: "#b3121b", bandText: "#f6d27a", accent: "#d4a017", deep: "#6e0b10" },
  decor: "toran-mango",
  border: "alpona",
  particles: ["marigold", "mango-leaf"],
  cardsHeading: { eyebrow: "নতুন বছর, নতুন সোনা", title: "Picked for Poila Boishakh" },
  cards: [
    { title: "Noboborsho Bride", subtitle: "Shola mukut, Banarasi and bridal gold", image: "/experiences/baisakh/c1.jpg", focus: "50% 59%", zoom: 1.4, to: "/products?search=bangles" },
    { title: "New Saree, New Gold", subtitle: "Jhumkas and chains for the new saree", image: "/experiences/baisakh/c2.jpg", focus: "45% 66%", zoom: 1.4, to: "/products?search=jhumka" },
    { title: "Halkhata Gifting", subtitle: "Light gold for family and friends", image: "/experiences/baisakh/c3.jpg", focus: "45% 54%", zoom: 1.45, to: "/products?search=silver" },
  ],
  ribbon: "শুভ নববর্ষ · Boishakh making-charge offers in store",
  collections: {
    title: "নতুন বছরের সংগ্রহ · New Year Collection",
    subtitle: "Fresh gold for the first day of 1434.",
    items: [
      { title: "Shakha-Pola", subtitle: "Red, white and gold for the wrist", image: "/experiences/baisakh/k1.jpg", focus: "40% 64%", zoom: 1.35, search: "bangles" },
      { title: "Saree Day Jewellery", subtitle: "Jhumkas and chains for the new saree", image: "/experiences/baisakh/k2.jpg", focus: "50% 64%", zoom: 1.45, search: "earrings" },
      { title: "Everyday Gold", subtitle: "Light pieces for every day of the year", image: "/experiences/baisakh/k3.jpg", focus: "50% 64%", zoom: 1.45, search: "silver" },
      { title: "New-Year Bride", subtitle: "Boishakh wedding season sets", image: "/experiences/baisakh/k4.jpg", focus: "50% 64%", zoom: 1.45, search: "bridal" },
    ],
  },
  picks: { title: "Boishakh Favourites", subtitle: "Pieces families are bringing home for Noboborsho.", search: "bangles", tags: ["Noboborsho Pick", "Most Loved", "Halkhata Gift", "Trending"] },
};

export default baisakh;
