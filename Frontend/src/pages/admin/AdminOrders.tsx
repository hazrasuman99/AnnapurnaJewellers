import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/axios";

type AdminOrder = {
  orderId: string;
  orderNumber: string;
  userId: string;
  totalAmount: number;
  status: string;
  isExchangeOrder: boolean;
  createdAt: string;
};

const statusColorMap: Record<string, string> = {
  PendingConfirmation: "bg-orange-100 text-orange-800", // 🆕
  PendingCODConfirmation: "bg-amber-100 text-amber-800",
  PaymentPending: "bg-yellow-100 text-yellow-800",
  Paid: "bg-green-100 text-green-800",
  PaymentFailed: "bg-red-100 text-red-800",
  Cancelled: "bg-gray-100 text-gray-700",
};

const AdminOrders = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const res = await api.get("/admin/orders");
        setOrders(res.data);
      } catch (err) {
        console.error("Failed to load orders", err);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  if (loading) {
    return <p className="text-sm text-gray-600">Loading orders…</p>;
  }

  const filteredOrders =
    statusFilter === "All"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>

      {/* 🔎 STATUS FILTERS */}
      <div className="flex gap-2 flex-wrap">
        {[
          "All",
          "PendingCODConfirmation",
          "PendingConfirmation",
          "Paid",
          "PaymentPending",
          "PaymentFailed",
        ].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1 rounded text-sm border ${
              statusFilter === status
                ? "bg-gray-900 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            {status === "PendingConfirmation"
              ? "Pending Confirmation"
              : status === "PaymentPending"
                ? "Pending Payment"
                : status === "PaymentFailed"
                  ? "Payment Failed"
                  : status}
          </button>
        ))}
      </div>

      {/* 📋 ORDERS TABLE */}
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 text-left">Order #</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {filteredOrders.map((order) => (
              <tr key={order.orderId} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">
                  <Link
                    to={`/admin/orders/${order.orderId}`}
                    className="text-blue-600 underline"
                  >
                    {order.orderNumber}
                  </Link>
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {order.userId.slice(0, 8)}…
                </td>

                <td className="px-4 py-3">
                  ₹{order.totalAmount.toLocaleString("en-IN")}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      statusColorMap[order.status] ??
                      "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {order.status === "PendingConfirmation"
                      ? "Pending Confirmation"
                      : order.status === "PendingCODConfirmation"
                        ? "COD Confirmation"
                        : order.status}
                  </span>
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {order.isExchangeOrder ? "Exchange" : "New"}
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminOrders;
