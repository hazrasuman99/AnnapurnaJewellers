import { Link, useSearchParams } from "react-router-dom";

const CheckoutSuccess = () => {
  const [params] = useSearchParams();
  const isPending = params.get("pending") === "true";
  const orderId = params.get("orderId");

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
          <svg
            className="h-8 w-8 text-amber-600"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-semibold text-gray-900 mb-2">
          Design Confirmation Requested
        </h1>

        <p className="text-sm text-gray-600 mb-6">
          Your order is received. Our team will review the design and contact
          you within 24 hours to confirm before processing payment.
        </p>

        <div className="space-y-2 text-sm text-gray-600 mb-8">
          <p>• You will receive a call or WhatsApp message from our team</p>
          <p>• A payment link will be sent once the design is confirmed</p>
          <p>• No amount has been charged yet</p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          {orderId && (
            <Link
              to={`/account/orders`}
              className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black"
            >
              Track My Order
            </Link>
          )}
          <Link
            to="/products"
            className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-20 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
        <svg
          className="h-8 w-8 text-green-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>

      <h1 className="text-2xl font-semibold text-gray-900 mb-2">
        Order Placed Successfully
      </h1>

      <p className="text-sm text-gray-600 mb-6">
        Thank you for your purchase. Your jewellery order has been confirmed and
        is being prepared with care.
      </p>

      <div className="space-y-2 text-sm text-gray-600 mb-8">
        <p>• You will receive an order confirmation shortly</p>
        <p>• Estimated delivery: 5–8 working days</p>
        <p>• Our team will keep you updated at every step</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-4">
        <Link
          to="/account/orders"
          className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black"
        >
          View My Orders
        </Link>

        <Link
          to="/products"
          className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default CheckoutSuccess;
