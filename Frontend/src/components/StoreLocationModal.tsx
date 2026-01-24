interface StoreLocationModalProps {
  open: boolean;
  onClose: () => void;
}

export default function StoreLocationModal({
  open,
  onClose,
}: StoreLocationModalProps) {
  if (!open) return null;

  const googleMapsLink = "https://maps.app.goo.gl/YUGBRhreDL8cthqc9";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white w-full max-w-lg rounded-xl shadow-xl relative overflow-hidden">
        {/* Close */}
        <button
          onClick={onClose}
          aria-label="Close"
          className="
    absolute top-3 right-3 z-20
    w-9 h-9 flex items-center justify-center
    rounded-full
    bg-white/90 backdrop-blur
    text-gray-700 text-xl font-semibold
    shadow-md
    hover:bg-red-50 hover:text-red-600
    focus:outline-none focus:ring-2 focus:ring-red-400
    transition
  "
        >
          ×
        </button>

        {/* 🗺️ Google Map Embed (NO API KEY REQUIRED) */}
        <iframe
          title="Annapurna Jewellers location map"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d287.1026088262809!2d88.225516624758!3d22.631950689352802!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f8810055459009%3A0x101d6e260da5e62c!2sANNAPURNA%20JEWELLERS!5e1!3m2!1sen!2sin!4v1769120172330!5m2!1sen!2sin"
          className="w-full h-56 border-0"
          loading="lazy"
        ></iframe>
        {/* Content */}
        <div className="p-6">
          <h2 className="text-2xl font-semibold text-yellow-700 mb-1">
            Visit Our Store 🏬
          </h2>

          <p className="text-gray-600 mb-4">
            We’d love to welcome you in person. Visit our store to explore our
            jewellery collections up close.
          </p>

          <div className="border rounded-lg p-4 mb-5">
            <p className="font-semibold text-gray-800">Annapurna Jewellers</p>
            <p className="text-sm text-gray-600">Howrah, West Bengal</p>

            <div className="mt-3 text-sm text-gray-700 space-y-1">
              <p>🕒 Mon – Sat: 10:00 AM – 7:00 PM</p>
              <p>📞 Call store for assistance</p>
            </div>
          </div>

          <a
            href={googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-yellow-600 text-white text-center px-4 py-2 rounded hover:bg-yellow-700"
          >
            Get Directions
          </a>
        </div>
      </div>
    </div>
  );
}
