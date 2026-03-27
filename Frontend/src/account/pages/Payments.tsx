import { useEffect, useState } from "react";
import { getPaymentsByUser } from "../services/accountApi";
import { Payment } from "../types/payment";

const Payments = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getPaymentsByUser();
        setPayments(data);
      } catch (e) {
        console.error("Failed to load payments", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return <p className="text-sm text-gray-600">Loading payments...</p>;
  }

  if (payments.length === 0) {
    return <p className="text-sm text-gray-600">No payment records found.</p>;
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-gray-900">Payments</h1>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Payment ID</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Method</th>
            </tr>
          </thead>

          <tbody>
            {payments.map((p) => (
              <tr key={p.paymentId} className="border-t border-gray-200">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {p.orderId}
                </td>
                <td className="px-4 py-3 text-gray-700">{p.reference}</td>
                <td className="px-4 py-3 text-gray-600">
                  {new Date(p.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  ₹{p.amount.toLocaleString("en-IN")}
                </td>
                <td
                  className={`px-4 py-3 font-medium ${
                    p.status === "Success"
                      ? "text-green-700"
                      : p.status === "Pending"
                        ? "text-yellow-700"
                        : "text-red-700"
                  }`}
                >
                  {p.status}
                </td>
                <td className="px-4 py-3 text-gray-600">{p.provider}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Payments;
