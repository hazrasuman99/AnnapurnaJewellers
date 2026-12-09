import type { Experience } from "./types";

/** Diwali / Kali Pujo (Kartik amavasya). Night palette, diyas, fairy lights, rangoli. */
const diwali: Experience = {
  mode: "diwali",
  greeting: { text: "শুভ দীপাবলি", lang: "bn", script: "bengali", translation: "Shubho Dipaboli · Happy Diwali & Kali Pujo" },
  hero: {
    image: "/experiences/diwali/hero.jpg",
    focus: "50% 60%",
    eyebrow: "Diwali · Kali Pujo",
    title: "Light up the festival in gold",
    subtitle: "Kali Pujo's night of a hundred diyas, and Lakshmi welcomed home in gold.",
    cta: { label: "Shop the Diwali collection", to: "/products?search=gold" },
    secondary: { label: "Diwali gifting", to: "/products?search=silver" },
  },
  palette: { band: "#3b0a45", bandText: "#ffd166", accent: "#ffb703", deep: "#1d0424" },
  decor: "fairy-lights",
  border: "rangoli",
  particles: ["diya-spark", "shiuli"],
  cardsHeading: { eyebrow: "আলোর উৎসব", title: "Shine this Diwali" },
  cards: [
    { title: "Kali Pujo Night", subtitle: "Bold gold for the night of the amavasya", image: "/experiences/diwali/c1.jpg", focus: "50% 74%", zoom: 1.3, to: "/products?search=necklace" },
    { title: "Diya Glow", subtitle: "Gold that catches the lamplight", image: "/experiences/diwali/c2.jpg", focus: "50% 75%", zoom: 1.2, to: "/products?search=gold" },
    { title: "Lakshmi at Home", subtitle: "Silk and gold to welcome prosperity", image: "/experiences/diwali/c3.jpg", focus: "50% 69%", zoom: 1.4, to: "/products?search=set" },
  ],
  ribbon: "শুভ দীপাবলি · Festive gift wrapping on every order",
  collections: {
    title: "কালীপুজো ও দীপাবলি · Festival of Lights",
    subtitle: "For the night of Kali Pujo and Lakshmi's welcome.",
    items: [
      { title: "Kali Pujo Night", subtitle: "Bold gold for the amavasya", image: "/experiences/diwali/k1.jpg", focus: "50% 59%", zoom: 1.45, search: "necklace" },
      { title: "Festive Gold", subtitle: "Layered gold for the evening", image: "/experiences/diwali/k2.jpg", focus: "50% 69%", zoom: 1.4, search: "gold" },
      { title: "Bajubandh", subtitle: "Armlets and bangles that shine", image: "/experiences/diwali/k3.jpg", focus: "50% 50%", zoom: 1, search: "gold" },
      { title: "Silk & Gold", subtitle: "Jewellery for the Benarasi", image: "/experiences/diwali/k4.jpg", focus: "50% 50%", zoom: 1, search: "earrings" },
    ],
  },
  picks: { title: "Diwali Favourites", subtitle: "Most-loved pieces for the festival of lights.", search: "gold", tags: ["Diwali Pick", "Most Loved", "Gift Favourite", "Trending"] },
};

export default diwali;
