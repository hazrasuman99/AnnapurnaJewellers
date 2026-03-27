import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5231";

type AdminPayment = {
  paymentId: string;
  paymentReference: string;
  orderId: string;
  method: string;
  provider: string;
  amount: number;
  status: string;
  createdAt: string;
  paidAt: string | null;
};

export default function AdminPayments() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/admin/payments`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load payments");
        return res.json();
      })
      .then((data) => {
        setPayments(data);
      })
      .catch(() => {
        setError("⚠️ Failed to load payments");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading payments...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Payments</h1>

      <table border={1} cellPadding={8} cellSpacing={0} width="100%">
        <thead>
          <tr>
            <th>Payment Ref</th>
            <th>Order ID</th>
            <th>Method</th>
            <th>Provider</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Paid At</th>
          </tr>
        </thead>

        <tbody>
          {payments.map((p) => (
            <tr key={p.paymentId}>
              <td>{p.paymentReference}</td>
              <td>{p.orderId.slice(0, 8)}</td>
              <td>{p.method}</td>
              <td>{p.provider}</td>
              <td>₹{p.amount}</td>
              <td>{p.status}</td>
              <td>{p.paidAt ? new Date(p.paidAt).toLocaleString() : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
