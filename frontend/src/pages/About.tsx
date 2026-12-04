import { Link } from "react-router-dom";

const values = [
  {
    icon: "✦",
    title: "Purity You Can Trust",
    desc: "Every piece we craft is BIS Hallmarked, ensuring the highest standards of gold and silver purity as mandated by the Government of India.",
  },
  {
    icon: "🤝",
    title: "Generations of Trust",
    desc: "For over three decades, families in Howrah and beyond have chosen Annapurna Jewellers for weddings, festivals, and life's most treasured moments.",
  },
  {
    icon: "✦",
    title: "Master Craftsmanship",
    desc: "Our artisans blend time-honoured Bengali jewellery traditions with contemporary finesse — each ornament a testament to skill passed down through generations.",
  },
  {
    icon: "💎",
    title: "Fair & Transparent Pricing",
    desc: "Live gold and silver rates with clear making charges — no hidden fees. What you see is exactly what you pay.",
  },
];

const milestones = [
  { year: "1990s", label: "Founded in Howrah, West Bengal" },
  { year: "2000s", label: "Expanded bridal & diamond collections" },
  { year: "2015", label: "BIS Hallmarking certified" },
  { year: "2024", label: "Launched online store & Gold Savings Scheme" },
];

export default function About() {
  return (
    <div className="bg-[color:var(--bg-primary)] text-gray-800">
      {/* ── Hero Banner ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/banner.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/70" />
        <div className="relative z-10 flex flex-col items-center justify-center text-center text-white px-6 py-32">
          <p className="uppercase tracking-widest text-sm mb-4 text-[color:var(--accent)]">
            Est. in Howrah, West Bengal
          </p>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6 max-w-3xl">
            Crafting Stories in Gold Since Decades
          </h1>
          <p className="text-lg text-gray-200 max-w-2xl">
            Annapurna Jewellers — where every ornament carries the warmth of a family tradition and the promise of lasting purity.
          </p>
        </div>
      </section>

      {/* ── Our Story ───────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-6 text-[color:var(--accent)]">
              Our Story
            </h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              Annapurna Jewellers was born in the heart of Howrah — a city with a rich heritage of Bengali craftsmanship. What began as a small workshop has grown into a trusted name that spans generations of loyal families.
            </p>
            <p className="text-gray-600 leading-relaxed mb-4">
              Our founder believed that jewellery is more than adornment — it is emotion. It carries the memory of a mother's blessing, the joy of a wedding morning, the quiet pride of a first purchase. That belief is woven into everything we do.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Today, Annapurna Jewellers offers an extensive range of gold, silver, and diamond ornaments — from intricate bridal sets to minimalist everyday pieces — each made with the same care and devotion that defined our earliest work.
            </p>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-xl">
            <img
              src="/about-store.jpg"
              alt="Annapurna Jewellers store in Howrah"
              className="w-full h-80 object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/banner.jpg";
              }}
            />
          </div>
        </div>
      </section>

      {/* ── Milestones ──────────────────────────────────────────────────── */}
      <section className="bg-[color:var(--bg-secondary)] py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">
            Our Journey
          </h2>
          <div className="relative">
            {/* Timeline line */}
            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[color:var(--accent)] opacity-30" />
            <div className="space-y-10">
              {milestones.map((m, i) => (
                <div
                  key={i}
                  className={`flex flex-col md:flex-row items-center gap-6 ${
                    i % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                  }`}
                >
                  <div className={`md:w-1/2 ${i % 2 === 0 ? "md:text-right" : "md:text-left"}`}>
                    <p className="text-2xl font-bold text-[color:var(--accent)]">{m.year}</p>
                    <p className="text-gray-600 mt-1">{m.label}</p>
                  </div>
                  <div className="hidden md:flex w-10 h-10 rounded-full bg-[color:var(--accent)] shrink-0 items-center justify-center text-white font-bold shadow-lg z-10">
                    {i + 1}
                  </div>
                  <div className="md:w-1/2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ──────────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">
          Why Families Choose Us
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {values.map((v, i) => (
            <div
              key={i}
              className="
                bg-[color:var(--bg-secondary)]
                rounded-2xl p-6
                text-center
                shadow-sm
                hover:shadow-md
                transition-shadow duration-300
              "
            >
              <div className="text-3xl mb-4">{v.icon}</div>
              <h3 className="font-semibold text-gray-800 mb-3">{v.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── BIS Hallmark Callout ─────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-yellow-50 to-amber-50 border-y border-yellow-200 py-14">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="text-4xl">🏅</span>
            <h2 className="text-2xl font-bold text-yellow-800">
              BIS Hallmarked Jewellery
            </h2>
          </div>
          <p className="text-yellow-900 leading-relaxed max-w-2xl mx-auto">
            All gold and silver ornaments at Annapurna Jewellers carry the Bureau of Indian Standards (BIS) Hallmark — your guarantee of verified metal purity. Shop with complete confidence.
          </p>
        </div>
      </section>

      {/* ── Visit CTA ───────────────────────────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold mb-4 text-gray-800">
          Come Visit Us
        </h2>
        <p className="text-gray-600 leading-relaxed mb-8">
          Our showroom in Howrah is open six days a week. Meet our team, explore our collection in person, and let us help you find the perfect piece for your occasion.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/contact"
            className="
              px-8 py-3 rounded-full
              bg-[color:var(--accent)] text-white font-medium
              transition-all duration-300
              hover:shadow-lg hover:brightness-110
            "
          >
            Get Directions & Hours
          </Link>
          <Link
            to="/products"
            className="
              px-8 py-3 rounded-full
              border border-[color:var(--accent)] text-[color:var(--accent)] font-medium
              transition-all duration-300
              hover:bg-[color:var(--accent)] hover:text-white
            "
          >
            Explore Collection Online
          </Link>
        </div>
      </section>
    </div>
  );
}
