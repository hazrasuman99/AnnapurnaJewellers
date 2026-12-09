import { useEffect, useState } from "react";
import { getAddresses } from "../../account/services/accountApi";
import { Address } from "../../account/types/address";
import { useAuth } from "../../contexts/AuthContext";

interface Props {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const AddressSelector = ({ selectedId, onSelect }: Props) => {
  const { isAuthenticated } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    getAddresses()
      .then((data) => {
        setAddresses(data);
        // Auto-select default or first address
        if (!selectedId && data.length > 0) {
          const def = data.find((a) => a.isDefaultShipping) ?? data[0];
          onSelect(def.id);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <section className="rounded-lg border bg-white p-6">
        <p className="text-sm text-gray-600">
          Please log in to select a delivery address.
        </p>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="rounded-lg border bg-white p-6 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
        <div className="h-16 bg-gray-100 rounded" />
      </section>
    );
  }

  if (addresses.length === 0) {
    return (
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">
          Delivery Address
        </h2>
        <p className="text-sm text-gray-500">
          No saved addresses.{" "}
          <a href="/account/addresses" className="text-[color:var(--accent)] underline">
            Add one
          </a>{" "}
          before checkout.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border bg-white p-6 mb-6">
      <h2 className="mb-4 text-sm font-semibold text-gray-700">
        Delivery Address
      </h2>

      <div className="space-y-3">
        {addresses.map((addr) => (
          <label
            key={addr.id}
            className={`
              flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition
              ${selectedId === addr.id
                ? "border-gray-900 bg-gray-50"
                : "border-gray-200 hover:border-gray-400"
              }
            `}
          >
            <input
              type="radio"
              name="address"
              value={addr.id}
              checked={selectedId === addr.id}
              onChange={() => onSelect(addr.id)}
              className="mt-0.5 accent-gray-900"
            />
            <div className="text-sm">
              <p className="font-medium text-gray-900">
                {addr.label && (
                  <span className="mr-2 text-xs uppercase tracking-wide text-gray-500 font-normal">
                    {addr.label}
                  </span>
                )}
                {addr.recipientName}
              </p>
              <p className="text-gray-600 mt-0.5">
                {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}, {addr.city}, {addr.state} – {addr.postalCode}
              </p>
              <p className="text-gray-500 mt-0.5">{addr.recipientPhone}</p>
              {addr.isDefaultShipping && (
                <span className="mt-1 inline-block text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                  Default
                </span>
              )}
            </div>
          </label>
        ))}
      </div>
    </section>
  );
};

export default AddressSelector;
