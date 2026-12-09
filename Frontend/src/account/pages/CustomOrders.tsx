import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyCustomOrders,
  type CustomOrder,
} from "../../services/customOrderApi";

const STATUS_COLOUR: Record<string, string> = {
  Draft: "text-gray-500 bg-gray-50 border-gray-200",
  Submitted: "text-blue-700 bg-blue-50 border-blue-200",
  UnderReview: "text-amber-700 bg-amber-50 border-amber-200",
  PendingCustomerInput: "text-orange-700 bg-orange-50 border-orange-200",
  Quoted: "text-purple-700 bg-purple-50 border-purple-200",
  QuoteSent: "text-purple-700 bg-purple-50 border-purple-200",
  QuoteAccepted: "text-green-700 bg-green-50 border-green-200",
  Confirmed: "text-green-700 bg-green-50 border-green-200",
  QuoteRejected: "text-red-700 bg-red-50 border-red-200",
  AdvancePaid: "text-teal-700 bg-teal-50 border-teal-200",
  InProduction: "text-cyan-700 bg-cyan-50 border-cyan-200",
  ReadyForApproval: "text-indigo-700 bg-indigo-50 border-indigo-200",
  ApprovedByCustomer: "text-green-700 bg-green-50 border-green-200",
  Fulfilled: "text-gray-600 bg-gray-100 border-gray-200",
  Delivered: "text-gray-600 bg-gray-100 border-gray-200",
  Cancelled: "text-red-700 bg-red-50 border-red-200",
};

export default function CustomOrders() {
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyCustomOrders()
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-28" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-semibold text-gray-900">Custom Orders</h1>
        <Link
          to="/account/custom-orders/new"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition"
        >
          + New Request
        </Link>
      </div>
      <p className="text-sm text-gray-500 mb-8">
        Track your custom jewellery requests and quotes.
      </p>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 py-16 text-center">
          <div className="text-5xl mb-5">✏️</div>
          <p className="text-base font-medium text-gray-800 mb-2">
            No custom requests yet
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Have a design in mind? Let our craftsmen bring it to life.
          </p>
          <Link
            to="/account/custom-orders/new"
            className="inline-block rounded-lg bg-amber-600 px-6 py-3 text-sm font-medium text-white hover:bg-amber-700 transition"
          >
            Start a New Request
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/account/custom-orders/${order.id}`}
              className="block rounded-xl border border-gray-200 bg-white p-5 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold text-gray-900">
                      {order.productType}
                    </p>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_COLOUR[order.status] ??
                        "text-gray-700 bg-gray-100 border-gray-200"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    #{order.requestNumber} · Submitted{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {order.description}
                  </p>
                </div>
                {order.quoteAmount && (
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-gray-500">Quote</p>
                    <p className="text-base font-bold text-amber-700">
                      ₹{order.quoteAmount.toLocaleString("en-IN")}
                    </p>
                  </div>
                )}
              </div>

              {order.adminNotes && (
                <div className="mt-3 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-800">
                  <span className="font-semibold">Note from us: </span>
                  {order.adminNotes}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
