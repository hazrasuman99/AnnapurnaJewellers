type WhyItem = {
  icon: string;
  title: string;
  description: string;
};

const whyItems: WhyItem[] = [
  {
    icon: "🔒",
    title: "Guaranteed Purity",
    description:
      "Every piece is HUID certified and thoroughly verified for authenticity.",
  },
  {
    icon: "⚖️",
    title: "Transparent Pricing",
    description:
      "Clear pricing with no hidden charges — what you see is what you pay.",
  },
  {
    icon: "🛠️",
    title: "Craftsmanship & Care",
    description:
      "Designed and finished with attention to detail by skilled artisans.",
  },
  {
    icon: "🤝",
    title: "Lifetime Relationship",
    description: "We believe in long-term trust, not one-time transactions.",
  },
  {
    icon: "🏬",
    title: "Local & Trusted",
    description:
      "A neighbourhood jeweller trusted by families for generations.",
  },
  {
    icon: "✨",
    title: "After-Sales Support",
    description:
      "From polishing to guidance, we’re always here after your purchase.",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="bg-[color:var(--bg-primary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            Why Choose Annapurna Jewellers
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            More than jewellery — we offer trust, transparency, and care that
            lasts a lifetime.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {whyItems.map((item, index) => (
            <div
              key={index}
              className="
                bg-[color:var(--bg-secondary)]
                rounded-2xl p-8 text-center
                transition-all duration-500
                hover:shadow-xl
              "
            >
              <div className="text-4xl mb-4">{item.icon}</div>

              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                {item.title}
              </h3>

              <p className="text-gray-600 text-sm leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
