type Testimonial = {
  name: string;
  location: string;
  message: string;
};

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Ananya S.",
    location: "Kolkata",
    message:
      "The craftsmanship is beautiful. I appreciated the confirmation call before they started making the jewellery.",
  },
  {
    name: "Rohit M.",
    location: "Pune",
    message:
      "Exactly as shown in the photos. Delivery was smooth and packaging felt premium.",
  },
  {
    name: "Shreya D.",
    location: "Bengaluru",
    message:
      "Very transparent pricing and polite staff. Felt comfortable ordering jewellery online.",
  },
];

export default function ProductTestimonials() {
  return (
    <section className="max-w-5xl mx-auto px-4">
      <h2 className="text-center text-lg font-medium text-gray-900 mb-8">
        What our customers say
      </h2>

      <div className="grid gap-6 md:grid-cols-3">
        {TESTIMONIALS.map((t, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-700 leading-relaxed">
              “{t.message}”
            </p>

            <p className="mt-4 text-xs text-gray-500">
              — {t.name}, {t.location}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
