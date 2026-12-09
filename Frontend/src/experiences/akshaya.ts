import type { Experience } from "./types";

/** Akshaya Tritiya (Baisakh shukla tritiya): gold bought today never diminishes. Royal gold. */
const akshaya: Experience = {
  mode: "akshaya",
  greeting: { text: "শুভ অক্ষয় তৃতীয়া", lang: "bn", script: "bengali", translation: "Shubho Akshaya Tritiya · Gold that never diminishes" },
  hero: {
    image: "/experiences/akshaya/hero.jpg",
    focus: "50% 30%",
    eyebrow: "Akshaya Tritiya",
    title: "Gold bought today grows with your family",
    subtitle: "The day for weddings, new beginnings and gold that is 'akshaya' — never diminishing.",
    cta: { label: "Shop Akshaya gold", to: "/products?search=gold" },
    secondary: { label: "Bridal sets", to: "/products?search=set" },
  },
  palette: { band: "#8a5a00", bandText: "#fff4cc", accent: "#e8b630", deep: "#3d2600" },
  decor: "toran-marigold",
  border: "gold-line",
  particles: ["coin", "marigold"],
  cardsHeading: { eyebrow: "অক্ষয় সোনা", title: "Gold for Akshaya Tritiya" },
  cards: [
    { title: "Bridal Gold", subtitle: "Sets for the wedding season ahead", image: "/experiences/akshaya/c1.jpg", focus: "50% 66%", zoom: 1.45, to: "/products?search=set" },
    { title: "Saree & Gold", subtitle: "Royal gold for the silk saree", image: "/experiences/akshaya/c2.jpg", focus: "50% 69%", zoom: 1.4, to: "/products?search=necklace" },
    { title: "Red & Gold", subtitle: "Bangles and necklaces for the day", image: "/experiences/akshaya/c3.jpg", focus: "50% 62%", zoom: 1.45, to: "/products?search=bangles" },
  ],
  ribbon: "শুভ অক্ষয় তৃতীয়া · Lock today's gold rate in store",
  collections: {
    title: "অক্ষয় সোনা · Akshaya Gold",
    subtitle: "Gold bought on Akshaya Tritiya never diminishes.",
    items: [
      { title: "Bridal Gold", subtitle: "For the wedding season ahead", image: "/experiences/akshaya/k1.jpg", focus: "50% 54%", zoom: 1.5, search: "bridal" },
      { title: "Saree & Gold", subtitle: "Royal gold for the silk saree", image: "/experiences/akshaya/k2.jpg", focus: "50% 64%", zoom: 1.45, search: "set" },
      { title: "New Bride", subtitle: "Gold for the wedding season ahead", image: "/experiences/akshaya/k3.jpg", focus: "50% 54%", zoom: 1.5, search: "bangles" },
      { title: "Saree Day", subtitle: "Jewellery for the silk saree", image: "/experiences/akshaya/k4.jpg", focus: "50% 69%", zoom: 1.4, search: "earrings" },
    ],
  },
  picks: { title: "Akshaya Favourites", subtitle: "Gold our customers choose for Akshaya Tritiya.", search: "gold", tags: ["Akshaya Pick", "Bridal Favourite", "Most Loved", "Trending"] },
};

export default akshaya;
