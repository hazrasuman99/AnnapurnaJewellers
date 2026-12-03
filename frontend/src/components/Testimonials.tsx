type Testimonial = {
  name: string;
  city: string;
  occasion: string;
  message: string;
  rating: number;
};

const testimonials: Testimonial[] = [
  {
    name: "Rina Mukherjee",
    city: "Howrah",
    occasion: "Wedding Jewellery",
    message:
      "I bought my wedding jewellery from Annapurna Jewellers, and even after years it shines like new. The trust and warmth they offer is rare.",
    rating: 5,
  },
  {
    name: "Amit Das",
    city: "Kolkata",
    occasion: "Anniversary Gift",
    message:
      "I wanted something special for our anniversary. They patiently guided me and helped me choose the perfect piece.",
    rating: 5,
  },
  {
    name: "Soma Banerjee",
    city: "Howrah",
    occasion: "Daily Wear",
    message:
      "Simple designs, honest pricing, and very friendly service. I keep coming back for my regular jewellery needs.",
    rating: 4,
  },
  {
    name: "Rahul Ghosh",
    city: "Bally",
    occasion: "Family Purchase",
    message:
      "Our family has trusted Annapurna Jewellers for years. Their transparency and quality have never disappointed us.",
    rating: 5,
  },
];

const Testimonials = () => {
  return (
    <section className="bg-[color:var(--bg-secondary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            What Our Customers Say
          </h2>
          <p className="text-gray-600 max-w-xl mx-auto">
            Stories of trust, joy, and relationships built over time.
          </p>
        </div>

        {/* Scroll Container */}
        <div className="flex gap-6 overflow-x-auto pb-6 snap-x snap-mandatory">
          {testimonials.map((t, index) => (
            <div
              key={index}
              className="
                min-w-[300px] max-w-[320px]
                bg-[color:var(--bg-primary)]
                rounded-2xl p-6
                shadow-sm
                transition-all duration-500
                hover:shadow-xl
                snap-start
              "
            >
              {/* Stars */}
              <div className="flex mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`text-sm ${
                      i < t.rating
                        ? "text-[color:var(--accent)]"
                        : "text-gray-300"
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>

              {/* Message */}
              <p className="text-gray-600 text-sm leading-relaxed mb-6">
                “{t.message}”
              </p>

              {/* Footer */}
              <div className="border-t pt-4">
                <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
                <p className="text-xs text-gray-500">
                  {t.city} · {t.occasion}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Hint */}
        <p className="text-center text-sm text-gray-400 mt-4">
          ← Swipe to read more stories →
        </p>
      </div>
    </section>
  );
};

export default Testimonials;
