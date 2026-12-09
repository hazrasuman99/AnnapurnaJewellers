import { useState } from "react";
import { STORE, whatsappLink } from "../config";

type FormState = {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
};

const INITIAL_FORM: FormState = {
  name: "",
  phone: "",
  email: "",
  subject: "",
  message: "",
};

export default function Contact() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // For now, simulate a brief delay and show success.
    // Wire this to a real backend endpoint when ready.
    await new Promise((r) => setTimeout(r, 800));
    setSubmitted(true);
    setSubmitting(false);
    setForm(INITIAL_FORM);
  };

  return (
    <div className="bg-[color:var(--bg-primary)] text-gray-800">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <section className="bg-[color:var(--bg-secondary)] py-16 text-center border-b border-gray-100">
        <p className="uppercase tracking-widest text-sm text-[color:var(--accent)] mb-2">
          We'd Love to Hear from You
        </p>
        <h1 className="text-4xl font-bold text-gray-800 mb-3">Visit Our Store</h1>
        <p className="text-gray-500 max-w-xl mx-auto">
          Drop by our showroom in Howrah, call us, or send a message below. We're happy to help you find the perfect jewellery.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-6 py-16 grid lg:grid-cols-2 gap-14">
        {/* ── Left: Store Info ──────────────────────────────────────────── */}
        <div className="space-y-10">
          {/* Address */}
          <div className="flex gap-4 items-start">
            <div className="text-2xl mt-0.5">📍</div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-1">Our Showroom</h3>
              <p className="text-gray-600 leading-relaxed">{STORE.address}</p>
            </div>
          </div>

          {/* Phone */}
          <div className="flex gap-4 items-start">
            <div className="text-2xl mt-0.5">📞</div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-1">Call Us</h3>
              <a
                href={`tel:${STORE.phoneTel}`}
                className="text-[color:var(--accent)] hover:underline font-medium"
              >
                {STORE.phoneDisplay}
              </a>
            </div>
          </div>

          {/* WhatsApp */}
          <div className="flex gap-4 items-start">
            <div className="text-2xl mt-0.5">💬</div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-1">WhatsApp</h3>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="
                  inline-flex items-center gap-2
                  bg-green-500 text-white
                  px-5 py-2.5 rounded-full
                  text-sm font-medium
                  hover:bg-green-600
                  transition-colors duration-200
                "
              >
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Store Hours */}
          <div className="flex gap-4 items-start">
            <div className="text-2xl mt-0.5">🕐</div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">Store Hours</h3>
              <ul className="space-y-1">
                {STORE.hours.map((h, i) => (
                  <li key={i} className="flex justify-between gap-8 text-gray-600 text-sm">
                    <span>{h.day}</span>
                    <span className="font-medium text-gray-700">{h.time}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Map Embed */}
          <div className="rounded-2xl overflow-hidden shadow-md border border-gray-100">
            <iframe
              title="Annapurna Jewellers Location"
              src={STORE.mapEmbedSrc}
              width="100%"
              height="260"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* ── Right: Contact Form ───────────────────────────────────────── */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Send Us a Message</h2>

          {submitted ? (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-10 text-center">
              <div className="text-4xl mb-4">✅</div>
              <h3 className="text-xl font-semibold text-green-800 mb-2">
                Message Received!
              </h3>
              <p className="text-green-700 leading-relaxed">
                Thank you for reaching out. Our team will get back to you within one business day. You can also reach us faster on WhatsApp.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-6 text-sm text-[color:var(--accent)] hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  className="
                    w-full border border-gray-200 rounded-xl px-4 py-3
                    text-gray-800 placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                    transition-shadow
                  "
                />
              </div>

              {/* Phone + Email */}
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98000 00000"
                    className="
                      w-full border border-gray-200 rounded-xl px-4 py-3
                      text-gray-800 placeholder-gray-400
                      focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                    "
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="
                      w-full border border-gray-200 rounded-xl px-4 py-3
                      text-gray-800 placeholder-gray-400
                      focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                    "
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <select
                  id="subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  className="
                    w-full border border-gray-200 rounded-xl px-4 py-3
                    text-gray-800 bg-white
                    focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                  "
                >
                  <option value="">Select a topic…</option>
                  <option value="product-enquiry">Product Enquiry</option>
                  <option value="custom-order">Custom Order / Design</option>
                  <option value="bridal-booking">Bridal Consultation</option>
                  <option value="exchange">Gold Exchange / Resale</option>
                  <option value="repair">Repair & Restoration</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={5}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Tell us how we can help…"
                  className="
                    w-full border border-gray-200 rounded-xl px-4 py-3
                    text-gray-800 placeholder-gray-400 resize-none
                    focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                  "
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="
                  w-full py-3 rounded-full
                  bg-[color:var(--accent)] text-white font-medium
                  transition-all duration-300
                  hover:brightness-110 hover:shadow-lg
                  disabled:opacity-60 disabled:cursor-not-allowed
                "
              >
                {submitting ? "Sending…" : "Send Message"}
              </button>

              <p className="text-xs text-gray-400 text-center">
                We typically respond within one business day. For faster replies, use WhatsApp.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
