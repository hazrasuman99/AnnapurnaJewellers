import { useState } from "react";
import StoreLocationModal from "./StoreLocationModal";

const VisitStore = () => {
  const [openMap, setOpenMap] = useState(false);

  return (
    <section className="bg-[color:var(--bg-secondary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
              Visit Our Store
            </h2>

            <p className="text-gray-600 mb-6 leading-relaxed">
              Jewellery is best experienced in person. Visit our store to see
              the craftsmanship up close, feel the purity, and choose with
              confidence.
            </p>

            <div className="border rounded-xl p-5 bg-[color:var(--bg-primary)] mb-6">
              <p className="font-semibold text-gray-800">Annapurna Jewellers</p>
              <p className="text-sm text-gray-600">Howrah, West Bengal</p>

              <div className="mt-3 text-sm text-gray-700 space-y-1">
                <p>🕒 Mon – Sat: 10:00 AM – 7:00 PM</p>
                <p>📞 Call store for assistance</p>
              </div>
            </div>

            <button
              onClick={() => setOpenMap(true)}
              className="
                bg-[color:var(--accent)]
                text-white
                px-8 py-3 rounded-full
                transition-all duration-300
                hover:shadow-[0_0_20px_var(--accent-soft)]
              "
            >
              View Store Location
            </button>
          </div>

          {/* Map Preview Card */}
          <div
            onClick={() => setOpenMap(true)}
            className="
              cursor-pointer
              rounded-2xl overflow-hidden
              transition-all duration-500
              hover:shadow-xl
              group
            "
          >
            <div className="relative">
              <iframe
                title="Annapurna Jewellers location map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d287.1026088262809!2d88.225516624758!3d22.631950689352802!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f8810055459009%3A0x101d6e260da5e62c!2sANNAPURNA%20JEWELLERS!5e1!3m2!1sen!2sin!4v1769120172330!5m2!1sen!2sin"
                className="w-full h-80 border-0"
                loading="lazy"
              />

              {/* Overlay hint */}
              <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <span className="bg-white text-gray-800 px-4 py-2 rounded-full text-sm shadow">
                  Click to open map
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      <StoreLocationModal open={openMap} onClose={() => setOpenMap(false)} />
    </section>
  );
};

export default VisitStore;
