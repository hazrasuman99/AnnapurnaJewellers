export default function CollectionIntro() {
  return (
    <section
      className="relative overflow-hidden animate-fadeIn"
      style={{ backgroundColor: "var(--bg-primary)" }}
    >
      {/* Brand visual texture (felt, not seen) */}
      <div
        className="absolute inset-0 image-depth opacity-[0.08]"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1602751584562-6e6e7f7f0f7d')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Experience-aware overlay */}
      <div className="absolute inset-0 brand-overlay pointer-events-none" />

      {/* Soft aura */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/60 to-white pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 py-32 text-center">
        {/* Eyebrow */}
        <p
          className="text-xs tracking-[0.35em] uppercase mb-6"
          style={{ color: "var(--text-secondary)" }}
        >
          Our Collection
        </p>

        {/* Headline */}
        <h1
          className="text-3xl md:text-5xl font-serif font-medium leading-tight mb-8"
          style={{ color: "var(--text-primary)" }}
        >
          Jewellery crafted for moments{" "}
          <br className="hidden sm:block" />
          that stay with you
        </h1>

        {/* Supporting copy (season-aware ready) */}
        <p
          className="max-w-2xl mx-auto text-base md:text-lg leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="copy-default">
            From everyday elegance to unforgettable celebrations, explore pieces
            designed to be worn, gifted, and cherished for years to come.
          </span>

          <span className="copy-festive">
            Designed to glow through festivals, rituals, and moments of joy.
          </span>

          <span className="copy-winter">
            Refined elegance crafted for calm evenings and timeless memories.
          </span>

          <span className="copy-occasion">
            Made for love stories, milestones, and once-in-a-lifetime moments.
          </span>

          <span className="copy-pujo">
            Laal-paar elegance for Pujo — jewellery to shine from Shashthi to Dashami.
          </span>

          <span className="copy-akshaya">
            The most auspicious day to bring gold home — prosperity that never fades.
          </span>

          <span className="copy-baisakh">
            Shubho Noborsho! Begin the new year with something golden.
          </span>

          <span className="copy-monsoon">
            Fresh as the first rain — emeralds, pearls, and gold that glows on grey days.
          </span>
        </p>
      </div>
    </section>
  );
}
