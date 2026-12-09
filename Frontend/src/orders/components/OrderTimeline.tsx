type Step = {
  key: string;
  label: string;
  description?: string;
};

// Canonical fulfilment flow (online orders)
const ONLINE_STEPS: Step[] = [
  { key: "Created",        label: "Order Placed",        description: "We've received your order" },
  { key: "PaymentPending", label: "Payment Pending",     description: "Awaiting payment confirmation" },
  { key: "Paid",           label: "Payment Confirmed",   description: "Payment received successfully" },
  { key: "Processing",     label: "Being Prepared",      description: "Our artisans are preparing your jewellery" },
  { key: "Shipped",        label: "Shipped",             description: "On its way to you" },
  { key: "Delivered",      label: "Delivered",           description: "Delivered to your doorstep" },
];

// COD flow
const COD_STEPS: Step[] = [
  { key: "Created",               label: "Order Placed",           description: "We've received your order" },
  { key: "PendingCODConfirmation",label: "Awaiting Confirmation",  description: "Our team will confirm your COD order" },
  { key: "Processing",            label: "Being Prepared",         description: "Our artisans are preparing your jewellery" },
  { key: "Shipped",               label: "Shipped",                description: "On its way to you" },
  { key: "Delivered",             label: "Delivered",              description: "Delivered to your doorstep" },
];

// Design confirmation flow
const CONFIRM_STEPS: Step[] = [
  { key: "Created",              label: "Order Placed",           description: "We've received your order" },
  { key: "PendingConfirmation",  label: "Design Review",          description: "Our team is reviewing your design" },
  { key: "PaymentPending",       label: "Payment Pending",        description: "Payment link sent to you" },
  { key: "Paid",                 label: "Payment Confirmed",      description: "Payment received" },
  { key: "Processing",           label: "Being Crafted",          description: "Our artisans are crafting your piece" },
  { key: "Shipped",              label: "Shipped",                description: "On its way to you" },
  { key: "Delivered",            label: "Delivered",              description: "Delivered to your doorstep" },
];

function pickSteps(status: string): Step[] {
  if (status === "PendingCODConfirmation") return COD_STEPS;
  if (status === "PendingConfirmation")    return CONFIRM_STEPS;
  return ONLINE_STEPS;
}

function getIndex(steps: Step[], status: string): number {
  const idx = steps.findIndex((s) => s.key === status);
  // Cancelled / failed — mark nothing as active
  if (status === "Cancelled" || status === "Failed") return -1;
  // If status not found in this flow, assume it's ahead of us
  return idx >= 0 ? idx : 0;
}

type Props = { status: string };

export default function OrderTimeline({ status }: Props) {
  const isCancelled = status === "Cancelled";
  const steps = pickSteps(status);
  const currentIndex = getIndex(steps, status);

  return (
    <ol className="relative space-y-0">
      {steps.map((step, idx) => {
        const done    = idx < currentIndex;
        const active  = idx === currentIndex;
        const pending = idx > currentIndex;

        return (
          <li key={step.key} className="flex gap-4">
            {/* Connector column */}
            <div className="flex flex-col items-center">
              <div
                className={`
                  mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0
                  ${isCancelled
                    ? "border-red-300 bg-red-50"
                    : done
                    ? "border-green-500 bg-green-500"
                    : active
                    ? "border-gray-900 bg-gray-900"
                    : "border-gray-300 bg-white"}
                `}
              >
                {done && !isCancelled && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {active && !isCancelled && (
                  <div className="h-2 w-2 rounded-full bg-white" />
                )}
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`w-0.5 flex-1 my-1 ${
                    done ? "bg-green-400" : "bg-gray-200"
                  }`}
                  style={{ minHeight: "1.5rem" }}
                />
              )}
            </div>

            {/* Text */}
            <div className="pb-6">
              <p className={`text-sm font-medium ${
                isCancelled
                  ? "text-red-500"
                  : active
                  ? "text-gray-900"
                  : done
                  ? "text-gray-700"
                  : "text-gray-400"
              }`}>
                {step.label}
                {active && !isCancelled && (
                  <span className="ml-2 inline-block rounded-full bg-gray-900 px-2 py-0.5 text-xs text-white font-normal">
                    Current
                  </span>
                )}
              </p>
              {step.description && (active || done) && !isCancelled && (
                <p className="mt-0.5 text-xs text-gray-500">{step.description}</p>
              )}
            </div>
          </li>
        );
      })}

      {isCancelled && (
        <li className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className="mt-0.5 h-5 w-5 rounded-full border-2 border-red-400 bg-red-400 flex items-center justify-center shrink-0">
              <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none">
                <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          <div className="pb-6">
            <p className="text-sm font-medium text-red-600">Order Cancelled</p>
            <p className="mt-0.5 text-xs text-gray-500">This order has been cancelled</p>
          </div>
        </li>
      )}
    </ol>
  );
}
