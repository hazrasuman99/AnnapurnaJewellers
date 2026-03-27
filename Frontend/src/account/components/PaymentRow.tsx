type Payment = {
  orderId: string;
  id: string;
  date: string;
  amount: string;
  status: string;
};

const statusStyles: Record<string, string> = {
  Success: "text-green-700",
  Pending: "text-yellow-700",
  Failed: "text-red-700",
};

const PaymentRow = ({ payment }: { payment: Payment }) => {
  return (
    <tr className="border-t border-gray-200">
      <td className="px-4 py-3 font-medium text-gray-900">{payment.orderId}</td>
      <td className="px-4 py-3 text-gray-700">{payment.id}</td>
      <td className="px-4 py-3 text-gray-600">{payment.date}</td>
      <td className="px-4 py-3 font-medium text-gray-900">{payment.amount}</td>
      <td className={`px-4 py-3 font-medium ${statusStyles[payment.status]}`}>
        {payment.status}
      </td>
    </tr>
  );
};

export default PaymentRow;
