const OurStory = () => {
  return (
    <section className="bg-[color:var(--bg-secondary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Image */}
          <div className="relative overflow-hidden rounded-2xl hover:shadow-xl transition-all duration-500">
            <img
              src="/story/store.jpg"
              alt="Annapurna Jewellers Store"
              className="w-full h-[420px] object-cover transition-transform duration-[3000ms] hover:scale-105"
            />
          </div>

          {/* Content */}
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-6">
              Our Story
            </h2>

            <p className="text-gray-600 leading-relaxed mb-4">
              Annapurna Jewellers began not merely as a store, but as a promise
              — a promise of purity, honesty, and craftsmanship that families
              could trust across generations.
            </p>

            <p className="text-gray-600 leading-relaxed mb-4">
              From weddings and anniversaries to everyday moments of joy, our
              jewellery has quietly become part of countless personal stories.
              Each piece we create carries the same care and devotion as the
              relationships it celebrates.
            </p>

            <p className="text-gray-600 leading-relaxed mb-8">
              Rooted in tradition and guided by integrity, we continue to serve
              our community with designs that balance timeless elegance and
              modern grace.
            </p>

            <div className="border-l-4 border-[color:var(--accent)] pl-4 text-gray-700 italic">
              “Jewellery is not about gold alone — it is about trust that shines
              for a lifetime.”
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OurStory;
