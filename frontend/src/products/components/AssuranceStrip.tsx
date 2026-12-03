export default function AssuranceStrip() {
  return (
    <section className="mt-24 border-t border-[color:var(--border-soft)] pt-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-6 text-center">
          {/* Item */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[color:var(--text-primary)]">
              Certified Purity
            </p>
            <p className="text-xs text-[color:var(--text-secondary)] leading-relaxed">
              BIS hallmarked gold & verified metal authenticity
            </p>
          </div>

          {/* Item */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[color:var(--text-primary)]">
              Transparent Pricing
            </p>
            <p className="text-xs text-[color:var(--text-secondary)] leading-relaxed">
              Clear breakup of metal, making & taxes
            </p>
          </div>

          {/* Item */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[color:var(--text-primary)]">
              Easy Returns
            </p>
            <p className="text-xs text-[color:var(--text-secondary)] leading-relaxed">
              Hassle-free returns as per store policy
            </p>
          </div>

          {/* Item */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[color:var(--text-primary)]">
              Lifetime Service
            </p>
            <p className="text-xs text-[color:var(--text-secondary)] leading-relaxed">
              Cleaning, polishing & care guidance
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
