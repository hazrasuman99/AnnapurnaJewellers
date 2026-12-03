import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { submitReview } from "../../services/reviewApi";
import { getProductDetails } from "../../services/productApi";

function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const LABELS = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}
          className="focus:outline-none"
        >
          <svg
            className={`h-8 w-8 transition-colors ${
              s <= (hover || value) ? "text-amber-400" : "text-gray-200"
            }`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
      {(hover || value) > 0 && (
        <span className="ml-2 text-sm text-gray-600 font-medium">
          {LABELS[hover || value]}
        </span>
      )}
    </div>
  );
}

export default function WriteReview() {
  const { productId } = useParams<{ productId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get("orderId");
  const [productName, setProductName] = useState("this product");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    getProductDetails(productId)
      .then((p) => setProductName(p.name))
      .catch(() => {});
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || rating === 0) {
      setError("Please select a star rating.");
      return;
    }
    if (!body.trim()) {
      setError("Please write a review before submitting.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await submitReview(productId, { rating, title: title.trim() || undefined, body: body.trim(), orderId: orderId ?? undefined });
      setSubmitted(true);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? "Unable to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="text-5xl mb-6">🌟</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-3">
          Thank you for your review!
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          Your review has been submitted and will appear on the product page
          after a quick verification (usually within 24 hours).
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate(`/products/${productId}`)}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-black transition"
          >
            Back to Product
          </button>
          {orderId && (
            <button
              onClick={() => navigate(`/account/orders/${orderId}`)}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back to Order
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-xl font-semibold text-gray-900 mb-1">Write a Review</h1>
      <p className="text-sm text-gray-500 mb-8">{productName}</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Star Rating */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Overall Rating <span className="text-red-500">*</span>
          </label>
          <StarPicker value={rating} onChange={setRating} />
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Review Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Summarise your experience in a headline…"
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          />
        </div>

        {/* Body */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Your Review <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            placeholder="Tell others what you liked or didn't like, how it looks in person, quality, packaging…"
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
          />
          <p className="mt-1 text-right text-xs text-gray-400">
            {body.length}/2000
          </p>
        </div>

        {/* Error */}
        {error && (
          <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* Guidelines */}
        <div className="rounded-lg bg-amber-50 border border-amber-100 px-4 py-3 text-xs text-amber-800 leading-relaxed">
          <p className="font-semibold mb-1">Review guidelines</p>
          <ul className="space-y-0.5 list-disc ml-4">
            <li>Focus on the product — quality, design, packaging</li>
            <li>Avoid personal information or external links</li>
            <li>Reviews are verified before publishing (24–48 hrs)</li>
          </ul>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || rating === 0}
          className="w-full rounded-lg bg-amber-600 py-3 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
        >
          {submitting ? "Submitting…" : "Submit Review"}
        </button>
      </form>
    </div>
  );
}
