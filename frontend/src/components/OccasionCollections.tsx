type OccasionItem = {
  title: string;
  subtitle: string;
  image: string;
};

const occasions: OccasionItem[] = [
  {
    title: "Wedding Celebrations",
    subtitle: "Timeless jewellery for a new beginning",
    image: "/occasions/wedding.jpg",
  },
  {
    title: "Festive Moments",
    subtitle: "Celebrate traditions with a golden glow",
    image: "/occasions/festive.jpg",
  },
  {
    title: "Anniversaries",
    subtitle: "Because love deserves something special",
    image: "/occasions/anniversary.jpg",
  },
  {
    title: "Gifting Joy",
    subtitle: "Thoughtful gifts for meaningful bonds",
    image: "/occasions/gifting.jpg",
  },
];

const OccasionCollections = () => {
  return (
    <section className="bg-[color:var(--bg-primary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            Jewellery for Every Occasion
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            From life’s grand milestones to everyday celebrations, find designs
            that perfectly match the moment.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {occasions.map((item, index) => (
            <div
              key={index}
              className="
                group relative cursor-pointer
                rounded-2xl overflow-hidden
                transition-all duration-500
                hover:shadow-xl
              "
            >
              {/* Image */}
              <div
                className="h-[360px] bg-cover bg-center transition-transform duration-[3000ms] group-hover:scale-110"
                style={{ backgroundImage: `url('${item.image}')` }}
              />

              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

              {/* Text */}
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <h3 className="text-xl font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-gray-200">{item.subtitle}</p>

                <span className="inline-block mt-4 text-sm font-medium text-[color:var(--accent)] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Explore Collection →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OccasionCollections;
