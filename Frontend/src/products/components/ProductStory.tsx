type ProductStoryProps = {
  description?: string;
  metal: string;
  purity: string;
  weight: number;
  category?: string;
};

export default function ProductStory({
  description,
  metal,
  purity,
  weight,
  category,
}: ProductStoryProps) {
  return (
    <section className="mt-24">
      <div className="max-w-3xl px-4 space-y-10">
        {/* Heading */}
        <h2 className="text-xl font-serif font-medium text-[color:var(--text-primary)]">
          About this jewellery
        </h2>

        {/* Narrative */}
        <p className="text-sm leading-relaxed text-[color:var(--text-secondary)]">
          {description ||
            "Designed with a focus on balance and wearability, this piece reflects timeless craftsmanship refined for modern living."}
        </p>

        {/* 🔹 HANDCRAFT + QC STRIP */}
        <div className="flex flex-wrap gap-3">
          <span className="rounded-full bg-gray-50 px-3 py-1 text-xs text-gray-700">
            🛠 Handcrafted by skilled artisans
          </span>
          <span className="rounded-full bg-gray-50 px-3 py-1 text-xs text-gray-700">
            ✔ Quality checked before dispatch
          </span>
        </div>

        {/* Specifications */}
        <div className="border-t border-[color:var(--border-soft)] pt-6 space-y-3 text-sm">
          <Spec label="Metal" value={metal} />
          <Spec label="Purity" value={purity} />
          <Spec label="Approx. Weight" value={`${weight} g`} />
          {category && <Spec label="Category" value={category} />}
        </div>
      </div>
    </section>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[color:var(--text-secondary)]">{label}</span>
      <span className="text-[color:var(--text-primary)] font-medium">
        {value}
      </span>
    </div>
  );
}
