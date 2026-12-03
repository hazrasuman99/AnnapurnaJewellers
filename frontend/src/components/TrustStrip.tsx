type TrustItem = {
  icon: string;
  title: string;
  description: string;
};

const trustItems: TrustItem[] = [
  {
    icon: "🛡️",
    title: "HUID certified Gold",
    description: "Certified purity you can trust",
  },
  {
    icon: "💎",
    title: "Authentic Jewellery",
    description: "Carefully tested & verified",
  },
  {
    icon: "🏬",
    title: "Trusted Local Jeweller",
    description: "Serving generations with honesty",
  },
  {
    icon: "⭐",
    title: "Loved by Customers",
    description: "4.9★ rating & repeat buyers",
  },
];

const TrustStrip = () => {
  return (
    <section className="bg-[color:var(--bg-primary)] border-b">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {trustItems.map((item, index) => (
            <div
              key={index}
              className="
                flex flex-col items-center text-center
                p-4 rounded-lg
                transition-all duration-500
                hover:shadow-lg
              "
            >
              <div className="text-3xl mb-3">{item.icon}</div>

              <h3 className="font-semibold text-gray-800 mb-1">{item.title}</h3>

              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustStrip;
