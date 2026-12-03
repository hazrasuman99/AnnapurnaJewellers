import { CheckoutPaymentMethod } from "../../account/types/payment";

type Props = {
  value: CheckoutPaymentMethod;
  onChange: (method: CheckoutPaymentMethod) => void;
};

const methods: {
  id: CheckoutPaymentMethod;
  title: string;
  description: string;
}[] = [
  {
    id: "UPI",
    title: "UPI",
    description: "Pay using Google Pay, PhonePe, Paytm & more",
  },
  {
    id: "Card",
    title: "Credit / Debit Card",
    description: "Visa, Mastercard, RuPay supported",
  },
  {
    id: "NetBanking",
    title: "Net Banking",
    description: "All major banks available",
  },
  {
    id: "COD",
    title: "Cash on Delivery",
    description: "Pay at your doorstep after confirmation",
  },
];

const PaymentMethodSelector = ({ value, onChange }: Props) => {
  return (
    <div>
      <h2 className="mb-4 text-base font-semibold text-gray-900">
        Payment Method
      </h2>

      <div className="space-y-3">
        {methods.map((method) => {
          const isSelected = value === method.id;

          return (
            <button
              key={method.id}
              type="button"
              onClick={() => onChange(method.id)}
              className={`
                w-full
                rounded-lg
                border
                p-4
                text-left
                transition
                ${
                  isSelected
                    ? "border-gray-900 bg-gray-50"
                    : "border-gray-200 hover:border-gray-400"
                }
              `}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {method.title}
                  </p>
                  <p className="mt-1 text-xs text-gray-600">
                    {method.description}
                  </p>
                </div>

                {/* Selection indicator */}
                <div
                  className={`
                    h-4 w-4 rounded-full border-2
                    ${
                      isSelected
                        ? "border-gray-900 bg-gray-900"
                        : "border-gray-300"
                    }
                  `}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PaymentMethodSelector;
