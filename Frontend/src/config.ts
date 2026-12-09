/**
 * App-wide configuration: the one place for store details and settings.
 * Values can be overridden per environment with VITE_* variables in Frontend/.env.
 */
const env = import.meta.env;

export const STORE = {
  name: "Annapurna Jewellers",

  // TODO: replace the placeholder numbers with the real store numbers (or set them in .env)
  phoneDisplay: env.VITE_STORE_PHONE_DISPLAY ?? "+91 98000 00000",
  phoneTel: env.VITE_STORE_PHONE_TEL ?? "+919800000000",
  whatsappNumber: env.VITE_STORE_WHATSAPP ?? "919800000000", // country code + number, no "+"
  email: env.VITE_STORE_EMAIL ?? "support@annapurnajewellers.com",

  address: "Annapurna Jewellers, Howrah, West Bengal, India",
  hours: [
    { day: "Monday – Saturday", time: "10:00 AM – 7:00 PM" },
    { day: "Sunday", time: "Closed" },
  ],
  hoursSummary: "Mon–Sat · 10:00 AM – 7:00 PM",

  mapsLink: "https://maps.app.goo.gl/YUGBRhreDL8cthqc9",
  mapEmbedSrc:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d287.1026088262809!2d88.225516624758!3d22.631950689352802!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f8810055459009%3A0x101d6e260da5e62c!2sANNAPURNA%20JEWELLERS!5e1!3m2!1sen!2sin!4v1769120172330!5m2!1sen!2sin",
} as const;

/** WhatsApp chat link with an optional pre-filled message. */
export function whatsappLink(message = `Hi ${STORE.name}, I have a query.`): string {
  return `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
