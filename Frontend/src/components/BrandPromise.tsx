import { useState } from "react";

const BrandPromise = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    if (!email.trim()) return;
    // later: call backend newsletter API
    setSubmitted(true);
    setEmail("");
  };

  return (
    <section className="bg-[color:var(--bg-primary)] py-24">
      <div className="max-w-4xl mx-auto px-6 text-center">
        {/* Headline */}
        <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
          A Promise of Purity, Always ✨
        </h2>

        {/* Copy */}
        <p className="text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed">
          We believe jewellery is more than gold and silver — it’s about trust,
          relationships, and moments that last a lifetime. Stay connected with
          us to discover new designs and thoughtful stories, shared only when it
          truly matters.
        </p>

        {/* Input */}
        {!submitted ? (
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="
                w-full sm:w-80
                px-5 py-3 rounded-full
                border border-gray-300
                bg-[color:var(--bg-primary)]
                text-gray-800
                transition-all duration-300
                focus:outline-none
                focus:border-[color:var(--accent)]
                focus:shadow-[0_0_0_2px_var(--accent-soft)]
              "
            />

            <button
              onClick={submit}
              className="
                bg-[color:var(--accent)]
                text-white
                px-8 py-3 rounded-full
                transition-all duration-300
                hover:shadow-[0_0_20px_var(--accent-soft)]
              "
            >
              Stay Connected
            </button>
          </div>
        ) : (
          <p className="text-green-600 font-medium">
            Thank you for staying connected 🤍
          </p>
        )}

        {/* Reassurance */}
        <p className="text-sm text-gray-400 mt-6">
          No spam. No pressure. Unsubscribe anytime.
        </p>
      </div>
    </section>
  );
};

export default BrandPromise;
