const BrandMoment = () => {
  return (
    <section className="relative min-h-[70vh] overflow-hidden">
      {/* Background Video */}
      <video
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster="/brand/moment-fallback.jpg"
      >
        <source src="/brand/moment.mp4" type="video/mp4" />
      </video>

      {/* Overlay */}
      <div className="brand-overlay absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />

      {/* Content */}
      <div className="relative z-10 flex items-center justify-center text-center min-h-[70vh] px-6">
        <div className="max-w-3xl">
          {/* Eyebrow */}
          <p
            className="
              brand-eyebrow
              text-[color:var(--accent)]
              uppercase tracking-widest
              text-sm mb-4
            "
          >
            Moments That Matter
          </p>

          {/* Heading */}
          <h2 className="brand-heading text-3xl md:text-5xl font-semibold text-white leading-tight mb-6">
            <span className="brand-line">Crafted for Celebrations.</span>
            <br />
            <span className="brand-line">Cherished for a Lifetime.</span>
          </h2>

          {/* Copy */}
          <p className="brand-copy text-gray-200 text-lg">
            From quiet everyday elegance to life’s grandest occasions, our
            jewellery is made to be part of your most meaningful moments.
          </p>
        </div>
      </div>
    </section>
  );
};

export default BrandMoment;
