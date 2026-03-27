const statusColor: Record<string, string> = {
  Success: "text-green-700",
  Pending: "text-yellow-700",
  Failed: "text-red-700",
};

const OrderPaymentBlock = ({ payment }: { payment: any }) => {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-gray-700">Payment</h2>

      <div className="rounded-lg border bg-white p-4 text-sm">
        <div className="flex justify-between">
          <span>Status</span>
          <span className={`font-medium ${statusColor[payment.status]}`}>
            {payment.status}
          </span>
        </div>

        <div className="mt-2 flex justify-between">
          <span>Amount</span>
          <span className="font-medium text-gray-900">
            ₹{payment.amount.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="mt-2 flex justify-between">
          <span>Reference</span>
          <span className="text-gray-600">{payment.paymentReference}</span>
        </div>
      </div>
    </div>
  );
};

export default OrderPaymentBlock;
