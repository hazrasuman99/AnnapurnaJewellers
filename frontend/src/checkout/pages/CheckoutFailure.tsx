import { Link } from "react-router-dom";

const CheckoutFailure = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-20 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
        <svg
          className="h-8 w-8 text-red-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </div>

      <h1 className="text-2xl font-semibold text-gray-900 mb-2">
        Payment Could Not Be Completed
      </h1>

      <p className="text-sm text-gray-600 mb-6">
        Don’t worry — no amount has been deducted. This can happen due to
        network issues or bank authorization failures.
      </p>

      <div className="space-y-2 text-sm text-gray-600 mb-8">
        <p>• Please check your payment method</p>
        <p>• Ensure sufficient balance or authorization</p>
        <p>• Try again in a few moments</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-4">
        <Link
          to="/checkout"
          className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black"
        >
          Try Payment Again
        </Link>

        <Link
          to="/cart"
          className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50"
        >
          Back to Cart
        </Link>
      </div>
    </div>
  );
};

export default CheckoutFailure;
