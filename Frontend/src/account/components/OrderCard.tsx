type Order = {
  id: string;
  date: string;
  status: string;
  amount: string;
};

const statusStyles: Record<string, string> = {
  Delivered: "bg-green-50 text-green-700",
  Processing: "bg-yellow-50 text-yellow-700",
  Cancelled: "bg-red-50 text-red-700",
};

const OrderCard = ({ order }: { order: Order }) => {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">{order.id}</p>
          <p className="text-xs text-gray-500">Ordered on {order.date}</p>
        </div>

        <div className="text-right">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
              statusStyles[order.status]
            }`}
          >
            {order.status}
          </span>
          <p className="mt-1 text-sm font-semibold text-gray-900">
            {order.amount}
          </p>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
