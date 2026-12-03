import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/axios";

export type OrderListItem = {
  orderId: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
};

const Orders = () => {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<OrderListItem[]>("/orders")
      .then((res) => setOrders(res.data))
      .finally(() => setLoading(false));
  }, []);

  // ===============================
  // INVOICE DOWNLOAD
  // ===============================
  const handleDownloadInvoice = async (
    e: React.MouseEvent,
    orderId: string,
    orderNumber: string,
  ) => {
    e.preventDefault(); // 🔥 stop Link navigation
    e.stopPropagation();

    try {
      setDownloading(orderId);

      const res = await api.get(`/orders/${orderId}/invoice`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" }),
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = `Invoice-${orderNumber}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Invoice download failed", err);
      alert("Unable to download invoice. Please try again.");
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return <p className="text-sm text-gray-600">Loading orders…</p>;
  }

  if (orders.length === 0) {
    return (
      <p className="text-sm text-gray-600">
        You haven’t placed any orders yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-gray-900">My Orders</h1>

      <div className="space-y-4">
        {orders.map((order) => (
          <Link
            key={order.orderId}
            to={`/account/orders/${order.orderId}`}
            className="
              block
              rounded-lg
              border
              border-gray-200
              bg-white
              p-5
              transition
              hover:border-gray-400
            "
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Order #{order.orderNumber}
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Placed on{" "}
                  {new Date(order.createdAt).toLocaleDateString("en-IN")}
                </p>
              </div>

              <span className="text-sm font-medium text-gray-900">
                ₹{order.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-gray-600">
              <span>
                Status:{" "}
                <span className="font-medium text-gray-900">
                  {order.status}
                </span>
              </span>

              <div className="flex items-center gap-4">
                {/* ✅ INVOICE DOWNLOAD */}
                {order.status === "Paid" && (
                  <button
                    onClick={(e) =>
                      handleDownloadInvoice(e, order.orderId, order.orderNumber)
                    }
                    disabled={downloading === order.orderId}
                    className="
                      text-indigo-600
                      font-medium
                      hover:underline
                      disabled:opacity-50
                    "
                  >
                    {downloading === order.orderId
                      ? "Downloading…"
                      : "Download Invoice"}
                  </button>
                )}

                <span className="underline">View details</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Orders;
