import api from "../../utils/axios";

type Props = {
  orderId: string;
  status: string;
  onUpdated: () => void;
};

const NEXT_STATUS: Record<string, string> = {
  Paid: "Processing",
  Processing: "Shipped",
  Shipped: "Delivered",
};

export default function AdminOrderStatusActions({
  orderId,
  status,
  onUpdated,
}: Props) {
  const nextStatus = NEXT_STATUS[status];

  if (!nextStatus) return null;

  const handleUpdate = async () => {
    await api.post(`/admin/orders/${orderId}/status`, {
      status: nextStatus,
    });

    onUpdated();
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
      <p className="text-sm text-gray-500">Order Status</p>

      <p className="text-base font-semibold text-gray-900">Current: {status}</p>

      <button
        onClick={handleUpdate}
        className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-900"
      >
        Mark as {nextStatus}
      </button>
    </div>
  );
}
