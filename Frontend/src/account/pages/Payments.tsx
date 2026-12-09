import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getOrders } from "../services/accountApi";
import { Order } from "../types/order";

// Payment info is embedded within orders; this page shows order-level payment summary
const Payments = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch(() => setError("Failed to load payment history"))
      .finally(() => setLoading(false));
  }, []);

  const statusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
      case "delivered":
        return "text-green-700 bg-green-50";
      case "pending":
      case "pendingconfirmation":
        return "text-yellow-700 bg-yellow-50";
      case "failed":
      case "cancelled":
        return "text-red-700 bg-red-50";
      default:
        return "text-gray-700 bg-gray-100";
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-lg border border-gray-200 bg-white h-14"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center">
        <p className="text-sm text-gray-500">No orders found.</p>
        <Link
          to="/products"
          className="mt-3 inline-block text-sm font-medium text-gray-900 underline underline-offset-2"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-gray-900">
        Payment History
      </h1>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {orders.map((o) => (
              <tr key={o.orderId} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {o.orderNumber}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {new Date(o.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="px-4 py-3 font-semibold text-gray-900">
                  ₹{o.totalAmount.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(o.status)}`}
                  >
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/account/orders/${o.orderId}`}
                    className="text-xs font-medium text-gray-600 hover:text-gray-900 underline underline-offset-2"
                  >
                    View Order
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-400">
        Showing {orders.length} order{orders.length !== 1 ? "s" : ""}
      </p>
    </div>
  );
};

export default Payments;
