import { STORE } from "../config";

const SupportSection = () => {
  return (
    <section className="bg-[color:var(--bg-secondary)] py-20">
      <div className="max-w-5xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            We’re Here to Help 🤍
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Whether you’re exploring designs, planning a special purchase, or
            simply have a question — feel free to reach out. We’ll be happy to
            assist you.
          </p>
        </div>

        {/* Support Options */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Call */}
          <div
            className="
              bg-[color:var(--bg-primary)]
              rounded-2xl p-6 text-center
              shadow-sm transition-all duration-300
              hover:shadow-lg
            "
          >
            <div className="text-3xl mb-4">📞</div>
            <h3 className="font-semibold text-gray-800 mb-2">Call Us</h3>
            <p className="text-sm text-gray-600 mb-4">
              Speak directly with our store team for quick guidance.
            </p>
            <a
              href="tel:+919999999999"
              className="
                relative inline-block
                text-[color:var(--accent)]
                font-medium
                after:absolute after:left-0 after:-bottom-1
                after:h-[1px] after:w-0
                after:bg-[color:var(--accent)]
                after:transition-all after:duration-300
                hover:after:w-full
              "
            >
              Call Store →
            </a>
          </div>

          {/* WhatsApp */}
          <div
            className="
              bg-[color:var(--bg-primary)]
              rounded-2xl p-6 text-center
              shadow-sm transition-all duration-300
              hover:shadow-lg
            "
          >
            <div className="text-3xl mb-4">💬</div>
            <h3 className="font-semibold text-gray-800 mb-2">WhatsApp</h3>
            <p className="text-sm text-gray-600 mb-4">
              Share queries or images and get a friendly response.
            </p>
            <a
              href="https://wa.me/919999999999"
              target="_blank"
              rel="noopener noreferrer"
              className="
                relative inline-block
                text-[color:var(--accent)]
                font-medium
                after:absolute after:left-0 after:-bottom-1
                after:h-[1px] after:w-0
                after:bg-[color:var(--accent)]
                after:transition-all after:duration-300
                hover:after:w-full
              "
            >
              Chat on WhatsApp →
            </a>
          </div>

          {/* Email */}
          <div
            className="
              bg-[color:var(--bg-primary)]
              rounded-2xl p-6 text-center
              shadow-sm transition-all duration-300
              hover:shadow-lg
            "
          >
            <div className="text-3xl mb-4">✉️</div>
            <h3 className="font-semibold text-gray-800 mb-2">Email Us</h3>
            <p className="text-sm text-gray-600 mb-4">
              Write to us anytime — we’ll respond thoughtfully.
            </p>
            <a
              href={`mailto:${STORE.email}`}
              className="
                relative inline-block
                text-[color:var(--accent)]
                font-medium
                after:absolute after:left-0 after:-bottom-1
                after:h-[1px] after:w-0
                after:bg-[color:var(--accent)]
                after:transition-all after:duration-300
                hover:after:w-full
              "
            >
              Send Email →
            </a>
          </div>
        </div>

        {/* Reassurance */}
        <div className="text-center mt-10 text-sm text-gray-500">
          We believe every conversation matters — whether it’s a question,
          suggestion, or concern.
        </div>
      </div>
    </section>
  );
};

export default SupportSection;
