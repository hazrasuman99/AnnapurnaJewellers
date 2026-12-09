import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { submitCustomOrder } from "../../services/customOrderApi";

// ─── Types ───────────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3 | 4;

interface FormState {
  // Step 1 — Design brief
  productType: string;
  description: string;
  referenceImageUrls: string[];

  // Step 2 — Metal & budget
  metalPreference: string;
  purityPreference: string;
  gemstonePreferences: string;
  budgetMin: number | "";
  budgetMax: number | "";

  // Step 3 — Callback
  callbackDate: string;
  callbackTimeSlot: string;
}

const PRODUCT_TYPES = [
  "Ring", "Necklace", "Earrings", "Bracelet",
  "Bangle", "Pendant", "Anklet", "Chain", "Other",
];

const METALS = ["Gold", "Silver", "Platinum", "Gold + Diamond", "Other"];
const PURITIES = ["18K", "22K", "24K", "92.5 Silver", "950 Platinum", "Not sure"];
const TIME_SLOTS = ["10:00 AM – 12:00 PM", "12:00 PM – 2:00 PM", "2:00 PM – 4:00 PM", "4:00 PM – 6:00 PM"];

const STEPS = [
  { n: 1, label: "Design Brief" },
  { n: 2, label: "Materials" },
  { n: 3, label: "Callback" },
  { n: 4, label: "Review" },
] as const;

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-0 mb-10">
      {STEPS.map((s, idx) => (
        <div key={s.n} className="flex items-center flex-1 last:flex-none">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors flex-shrink-0
              ${s.n < current
                ? "bg-green-600 text-white"
                : s.n === current
                ? "bg-amber-600 text-white"
                : "bg-gray-100 text-gray-400"
              }`}
          >
            {s.n < current ? "✓" : s.n}
          </div>
          <span
            className={`hidden sm:inline ml-2 text-xs font-medium whitespace-nowrap ${
              s.n === current ? "text-gray-900" : "text-gray-400"
            }`}
          >
            {s.label}
          </span>
          {idx < STEPS.length - 1 && (
            <div
              className={`flex-1 h-px mx-3 ${
                s.n < current ? "bg-green-400" : "bg-gray-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function CustomOrder() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [requestNumber, setRequestNumber] = useState("");

  const [form, setForm] = useState<FormState>({
    productType: "",
    description: "",
    referenceImageUrls: [],
    metalPreference: "",
    purityPreference: "",
    gemstonePreferences: "",
    budgetMin: "",
    budgetMax: "",
    callbackDate: "",
    callbackTimeSlot: "",
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        productType: form.productType,
        description: form.description,
        metalPreference: form.metalPreference || undefined,
        purityPreference: form.purityPreference || undefined,
        gemstonePreferences: form.gemstonePreferences || undefined,
        budgetMin: form.budgetMin !== "" ? Number(form.budgetMin) : undefined,
        budgetMax: form.budgetMax !== "" ? Number(form.budgetMax) : undefined,
        referenceImageUrls: form.referenceImageUrls,
        callbackDate: form.callbackDate || undefined,
        callbackTimeSlot: form.callbackTimeSlot || undefined,
      };
      const result = await submitCustomOrder(payload);
      setRequestNumber(result.requestNumber ?? "");
      setSubmitted(true);
    } catch {
      alert("Unable to submit request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="text-5xl mb-6">💍</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-3">
          Request Submitted!
        </h1>
        {requestNumber && (
          <p className="text-sm text-gray-500 mb-2">
            Request #{requestNumber}
          </p>
        )}
        <p className="text-sm text-gray-600 mb-6">
          Our jewellery expert will call you at your preferred time to discuss
          your design and provide a quote.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate("/account/custom-orders")}
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-amber-700 transition"
          >
            View My Requests
          </button>
          <button
            onClick={() => navigate("/products")}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-xl font-semibold text-gray-900 mb-1">
        Custom Jewellery Request
      </h1>
      <p className="text-sm text-gray-500 mb-8">
        Tell us your dream design — we'll craft it for you.
      </p>

      <StepIndicator current={step} />

      {/* ── Step 1: Design Brief ── */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              What would you like made? <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRODUCT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set("productType", t)}
                  className={`rounded-lg border py-2 text-sm font-medium transition-colors
                    ${form.productType === t
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Describe your design <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={5}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={2000}
              placeholder="Describe the design, occasion, special engravings, style inspiration, etc…"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">
              {form.description.length}/2000
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Reference image URLs{" "}
              <span className="text-xs text-gray-400">(optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://example.com/inspiration.jpg"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const val = (e.target as HTMLInputElement).value.trim();
                  if (val) {
                    set("referenceImageUrls", [...form.referenceImageUrls, val]);
                    (e.target as HTMLInputElement).value = "";
                  }
                }
              }}
            />
            <p className="text-xs text-gray-400 mt-1">
              Press Enter to add each URL
            </p>
            {form.referenceImageUrls.length > 0 && (
              <ul className="mt-2 space-y-1">
                {form.referenceImageUrls.map((url, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-gray-600">
                    <span className="truncate flex-1">{url}</span>
                    <button
                      onClick={() =>
                        set(
                          "referenceImageUrls",
                          form.referenceImageUrls.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-red-400 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            disabled={!form.productType || !form.description.trim()}
            onClick={() => setStep(2)}
            className="w-full rounded-lg bg-gray-900 py-3 text-sm font-medium text-white hover:bg-black disabled:opacity-50 transition"
          >
            Continue
          </button>
        </div>
      )}

      {/* ── Step 2: Materials & Budget ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Metal preference
            </label>
            <div className="flex flex-wrap gap-2">
              {METALS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => set("metalPreference", form.metalPreference === m ? "" : m)}
                  className={`rounded-full border px-4 py-1.5 text-sm transition-colors
                    ${form.metalPreference === m
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Purity preference
            </label>
            <div className="flex flex-wrap gap-2">
              {PURITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => set("purityPreference", form.purityPreference === p ? "" : p)}
                  className={`rounded-full border px-4 py-1.5 text-sm transition-colors
                    ${form.purityPreference === p
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                    }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Gemstone preferences{" "}
              <span className="text-xs text-gray-400">(optional)</span>
            </label>
            <input
              type="text"
              value={form.gemstonePreferences}
              onChange={(e) => set("gemstonePreferences", e.target.value)}
              placeholder="e.g. Ruby, Emerald, no stones"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Budget range (₹){" "}
              <span className="text-xs text-gray-400">(optional)</span>
            </label>
            <div className="flex gap-3">
              <input
                type="number"
                value={form.budgetMin}
                onChange={(e) =>
                  set("budgetMin", e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="Min"
                min={0}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <span className="self-center text-gray-400">–</span>
              <input
                type="number"
                value={form.budgetMax}
                onChange={(e) =>
                  set("budgetMax", e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="Max"
                min={0}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex-1 rounded-lg bg-gray-900 py-3 text-sm font-medium text-white hover:bg-black transition"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Callback ── */}
      {step === 3 && (
        <div className="space-y-5">
          <p className="text-sm text-gray-600">
            When should our jewellery expert call you?
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Preferred date
            </label>
            <input
              type="date"
              value={form.callbackDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => set("callbackDate", e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Preferred time slot
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => set("callbackTimeSlot", slot)}
                  className={`rounded-lg border py-2.5 text-sm font-medium transition-colors
                    ${form.callbackTimeSlot === slot
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-blue-800">
            We're available Mon–Sat, 10 AM – 7 PM. If we miss you, we'll follow
            up via SMS.
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              onClick={() => setStep(4)}
              className="flex-1 rounded-lg bg-gray-900 py-3 text-sm font-medium text-white hover:bg-black transition"
            >
              Review Request
            </button>
          </div>
        </div>
      )}

      {/* ── Step 4: Review & Submit ── */}
      {step === 4 && (
        <div className="space-y-5">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 space-y-4 text-sm">
            <Section label="Design Brief">
              <p className="font-medium text-gray-800">{form.productType}</p>
              <p className="text-gray-600 mt-1 whitespace-pre-wrap">{form.description}</p>
              {form.referenceImageUrls.length > 0 && (
                <div className="mt-2 space-y-1">
                  {form.referenceImageUrls.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs text-amber-700 truncate hover:underline"
                    >
                      {url}
                    </a>
                  ))}
                </div>
              )}
            </Section>

            <div className="border-t border-gray-200 pt-4">
              <Section label="Materials">
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-gray-700">
                  {form.metalPreference && <span>Metal: {form.metalPreference}</span>}
                  {form.purityPreference && <span>Purity: {form.purityPreference}</span>}
                  {form.gemstonePreferences && (
                    <span>Gemstones: {form.gemstonePreferences}</span>
                  )}
                  {form.budgetMin !== "" && form.budgetMax !== "" && (
                    <span>
                      Budget: ₹{Number(form.budgetMin).toLocaleString("en-IN")} –
                      ₹{Number(form.budgetMax).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
              </Section>
            </div>

            {(form.callbackDate || form.callbackTimeSlot) && (
              <div className="border-t border-gray-200 pt-4">
                <Section label="Callback">
                  <p className="text-gray-700">
                    {form.callbackDate &&
                      new Date(form.callbackDate).toLocaleDateString("en-IN", {
                        weekday: "long",
                        day: "2-digit",
                        month: "long",
                      })}
                    {form.callbackDate && form.callbackTimeSlot && " · "}
                    {form.callbackTimeSlot}
                  </p>
                </Section>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(3)}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 rounded-lg bg-amber-600 py-3 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
            >
              {submitting ? "Submitting…" : "Submit Request"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1.5">
        {label}
      </p>
      {children}
    </div>
  );
}
