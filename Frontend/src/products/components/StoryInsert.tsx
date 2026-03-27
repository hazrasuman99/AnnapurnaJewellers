export default function StoryInsert() {
  return (
    <section className="relative overflow-hidden rounded-xl bg-[#f7f4ef]">
      {/* soft overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/60 via-transparent to-white/60 pointer-events-none" />

      <div className="relative max-w-4xl mx-auto px-6 py-16 text-center">
        <p className="text-sm tracking-widest text-gray-500 uppercase mb-4">
          Crafted with intention
        </p>

        <h3 className="text-2xl md:text-3xl font-serif font-medium text-gray-900 leading-snug mb-6">
          Jewellery designed to be worn,
          <br className="hidden sm:block" />
          gifted, and remembered
        </h3>

        <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Each piece reflects a balance of tradition and modern elegance —
          created for everyday rituals as well as life’s most meaningful
          celebrations.
        </p>
      </div>
    </section>
  );
}
