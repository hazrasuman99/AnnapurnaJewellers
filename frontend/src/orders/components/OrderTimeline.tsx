type Props = {
  status: string;
};

const STEPS = [
  "Created",
  "PaymentPending",
  "Paid",
  "Processing",
  "Shipped",
  "Delivered",
];

const LABELS: Record<string, string> = {
  Created: "Order Placed",
  PaymentPending: "Payment Pending",
  Paid: "Payment Received",
  Processing: "Processing",
  Shipped: "Shipped",
  Delivered: "Delivered",
};

export default function OrderTimeline({ status }: Props) {
  const currentIndex = STEPS.indexOf(status);

  return (
    <div className="rounded-lg border bg-white p-5 space-y-4">
      <h3 className="text-base font-semibold text-gray-900">Order Progress</h3>

      <ol className="space-y-3">
        {STEPS.map((step, idx) => {
          const isCompleted = idx <= currentIndex;

          return (
            <li key={step} className="flex items-center gap-3">
              <span
                className={`h-3 w-3 rounded-full ${
                  isCompleted ? "bg-green-600" : "bg-gray-300"
                }`}
              />
              <span
                className={`text-sm ${
                  isCompleted ? "text-gray-900" : "text-gray-500"
                }`}
              >
                {LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
