import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProductReviews, type Review } from "../../services/reviewApi";

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={`h-4 w-4 ${s <= rating ? "text-amber-400" : "text-gray-200"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

interface Props {
  productId: string;
}

export default function ReviewsSummaryWidget({ productId }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    getProductReviews(productId)
      .then((r) => setReviews(r.filter((rv) => rv.status === "Approved")))
      .catch(() => {});
  }, [productId]);

  if (reviews.length === 0) return null;

  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const top3 = reviews.slice(0, 3);

  return (
    <div className="border-t border-gray-100 pt-8 mt-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-800">
          Customer Reviews
        </h3>
        <Link
          to={`/products/${productId}/reviews`}
          className="text-xs text-amber-700 hover:underline"
        >
          See all {reviews.length} reviews →
        </Link>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <span className="text-4xl font-bold text-gray-900">{avg.toFixed(1)}</span>
        <div>
          <StarRating rating={Math.round(avg)} />
          <p className="text-xs text-gray-500 mt-1">{reviews.length} verified reviews</p>
        </div>
      </div>

      <div className="space-y-4">
        {top3.map((r) => (
          <div key={r.id} className="rounded-lg bg-gray-50 p-4 text-sm">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <StarRating rating={r.rating} />
                {r.isVerifiedPurchase && (
                  <span className="text-xs text-green-700 font-medium">✓ Verified Purchase</span>
                )}
              </div>
              <span className="text-xs text-gray-400">
                {new Date(r.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
              </span>
            </div>
            {r.title && <p className="font-medium text-gray-800 mb-1">{r.title}</p>}
            {r.body && <p className="text-gray-600 line-clamp-3">{r.body}</p>}
            {r.reply && (
              <div className="mt-2 ml-3 border-l-2 border-amber-200 pl-3 text-xs text-gray-600 italic">
                <span className="font-semibold not-italic">{r.reply.replierName}: </span>
                {r.reply.body}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
