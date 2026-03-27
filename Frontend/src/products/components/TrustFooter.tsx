export default function TrustFooter() {
  return (
    <section className="border-t bg-white">
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 text-center">
          {/* Trust item */}
          <div className="space-y-3">
            <p className="text-sm tracking-widest text-gray-500 uppercase">
              Certified Purity
            </p>
            <p className="text-gray-700 leading-relaxed">
              Every piece is verified for authenticity and quality you can
              trust.
            </p>
          </div>

          {/* Trust item */}
          <div className="space-y-3">
            <p className="text-sm tracking-widest text-gray-500 uppercase">
              Secure Payments
            </p>
            <p className="text-gray-700 leading-relaxed">
              Safe and encrypted transactions for complete peace of mind.
            </p>
          </div>

          {/* Trust item */}
          <div className="space-y-3">
            <p className="text-sm tracking-widest text-gray-500 uppercase">
              Easy Returns
            </p>
            <p className="text-gray-700 leading-relaxed">
              Simple and transparent return policies designed around you.
            </p>
          </div>

          {/* Trust item */}
          <div className="space-y-3">
            <p className="text-sm tracking-widest text-gray-500 uppercase">
              Trusted Craftsmanship
            </p>
            <p className="text-gray-700 leading-relaxed">
              Thoughtfully crafted jewellery made to be cherished for years.
            </p>
          </div>
        </div>

        {/* closing line */}
        <div className="mt-14 text-center">
          <p className="text-gray-500 max-w-2xl mx-auto leading-relaxed">
            Discover jewellery that blends heritage, elegance, and trust —
            designed to accompany you through every meaningful moment.
          </p>
        </div>
      </div>
    </section>
  );
}
