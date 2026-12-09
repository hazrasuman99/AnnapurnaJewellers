import { Link } from "react-router-dom";

/**
 * Privacy, Terms and Return & Exchange pages.
 * The facts here match how the site works today (7-day return window from delivery, cancellation before
 * dispatch, refunds after pickup, payments through Razorpay). Have them reviewed before launch;
 * points marked "confirm" are business decisions the code does not settle.
 */

type Section = { heading: string; body: (string | string[])[] };
type Policy = { title: string; intro: string; sections: Section[] };

const UPDATED = "9 December 2026";
const CONTACT = "+91 99999 99999";

const POLICIES: Record<"privacy" | "terms" | "refund", Policy> = {
  privacy: {
    title: "Privacy Policy",
    intro:
      "This policy explains what information Annapurna Jewellers collects when you use our website, why we collect it, and how we look after it.",
    sections: [
      {
        heading: "What we collect",
        body: [
          [
            "Account details: your name, email address and mobile number.",
            "Delivery details: the addresses you save for orders.",
            "Order details: what you buy, order status, returns and gold savings scheme instalments.",
            "Wishlist and bag: items you save. If you are not signed in, your wishlist is kept only on your device.",
            "Basic technical data such as your browser type, used to keep the site working and secure.",
          ],
        ],
      },
      {
        heading: "Payments",
        body: [
          "Payments are processed by Razorpay. Your card, UPI or bank details are entered on Razorpay's secure checkout and are never stored on our servers. We only receive a payment reference and whether the payment succeeded.",
        ],
      },
      {
        heading: "How we use your information",
        body: [
          [
            "To process, deliver and support your orders, returns and refunds.",
            "To send order updates by email, SMS or WhatsApp.",
            "To run your loyalty points and gold savings scheme.",
            "To issue GST invoices, as required by law.",
          ],
          "We do not sell your personal information.",
        ],
      },
      {
        heading: "Who we share it with",
        body: [
          "Only with the services needed to complete your order: our payment provider (Razorpay), courier partners for delivery and pickup, and messaging providers for order updates. We may also share information where the law requires it.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "We keep order and invoice records for as long as tax law requires. You can ask us to delete your account; we will remove what we are not legally required to keep.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          `You can update your details from your account at any time. To ask what we hold about you, or to have it corrected or deleted, call us on ${CONTACT} or visit our store.`,
        ],
      },
    ],
  },

  terms: {
    title: "Terms & Conditions",
    intro:
      "These terms apply when you browse or buy from the Annapurna Jewellers website. By placing an order you agree to them.",
    sections: [
      {
        heading: "Prices",
        body: [
          "Jewellery prices follow the day's gold and silver rates. The price shown includes the metal value, making charges and GST, itemised on each product page. The price is fixed when you place your order; it does not change if rates move afterwards.",
        ],
      },
      {
        heading: "Purity and certification",
        body: [
          "Our gold jewellery is BIS hallmarked with a HUID (Hallmark Unique Identification) number, which you can verify on the BIS CARE app. Weights shown are approximate; your invoice states the exact weight of the piece you receive.",
        ],
      },
      {
        heading: "Orders",
        body: [
          "An order is confirmed once payment succeeds. Some pieces are made to order or need our confirmation before processing; these are marked on the product page, and we will contact you before we begin. We may cancel an order and refund it in full if a piece becomes unavailable or a price was shown in error.",
        ],
      },
      {
        heading: "Cancellation",
        body: [
          "You can cancel an order from your account before it is dispatched. Once dispatched, it can be returned under our Return & Exchange policy instead.",
        ],
      },
      {
        heading: "Delivery",
        body: [
          "We ship insured, in tamper-proof packaging. Please check the package before accepting it, and refuse it if the seal is broken. Delivery times shown are estimates.",
        ],
      },
      {
        heading: "Gold savings scheme",
        body: [
          "Scheme instalments, bonus and redemption follow the plan you enrol in. The redeemable amount can be used only towards jewellery purchases and cannot be withdrawn as cash.",
        ],
      },
      {
        heading: "Governing law",
        body: ["These terms are governed by the laws of India. Disputes fall under the courts of Howrah, West Bengal."],
      },
    ],
  },

  refund: {
    title: "Return & Exchange",
    intro: "We want you to love every piece. If something isn't right, here is how returns, exchanges and refunds work.",
    sections: [
      {
        heading: "Returns within 7 days",
        body: [
          "You can request a return within 7 days of delivery from My Orders in your account. The piece must be unworn and unaltered, with its tags, certificate, invoice and original packaging.",
        ],
      },
      {
        heading: "What cannot be returned",
        body: [
          [
            "Made-to-order and custom pieces.",
            "Pieces that have been resized, engraved or altered at your request.",
            "Gold coins and bars.",
          ],
        ],
      },
      {
        heading: "How it works",
        body: [
          [
            "Request the return from My Orders and tell us why.",
            "We review the request and arrange a free, insured pickup.",
            "Once the piece reaches us, we check it, usually within 2–3 working days.",
            "After the check, we refund the full amount you paid to your original payment method.",
          ],
          "Refunds usually reach your account within 5–7 working days, depending on your bank.",
        ],
      },
      {
        heading: "Exchange",
        body: [
          "You can exchange a piece bought from us for another design at our store. The current value of the metal in your piece goes towards the new one, at that day's rate.",
        ],
      },
      {
        heading: "Damaged or wrong item",
        body: [
          `If your parcel arrives damaged or you received the wrong piece, contact us within 48 hours of delivery on ${CONTACT}, with photos. We will replace it or refund you in full.`,
        ],
      },
    ],
  },
};

export default function PolicyPage({ kind }: { kind: keyof typeof POLICIES }) {
  const p = POLICIES[kind];
  return (
    <article className="mx-auto max-w-3xl px-5 py-10 md:py-16 text-ink">
      <h1 className="text-3xl md:text-4xl font-serif font-semibold">{p.title}</h1>
      <p className="mt-2 text-sm text-ink-muted">Last updated {UPDATED}</p>
      <p className="mt-6 text-base leading-relaxed">{p.intro}</p>

      {p.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-xl font-semibold">{s.heading}</h2>
          {s.body.map((b, i) =>
            Array.isArray(b) ? (
              <ul key={i} className="mt-3 list-disc pl-5 space-y-1.5 leading-relaxed">
                {b.map((li) => <li key={li}>{li}</li>)}
              </ul>
            ) : (
              <p key={i} className="mt-3 leading-relaxed">{b}</p>
            ),
          )}
        </section>
      ))}

      <p className="mt-12 text-sm text-ink-muted">
        Questions? <Link to="/contact" className="underline">Contact us</Link> or call {CONTACT}.
      </p>
    </article>
  );
}
