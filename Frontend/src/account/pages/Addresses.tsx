import { useEffect, useState } from "react";
import AddressCard from "../components/AddressCard";
import AddressForm from "../components/AddressForm";
import { getAddresses } from "../services/accountApi";
import { Address } from "../types/address";

const Addresses = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAddresses();
        setAddresses(data);
      } catch (e) {
        console.error("Failed to load addresses", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return <p className="text-sm text-gray-600">Loading addresses...</p>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Addresses</h1>

        <button
          onClick={() => setShowForm(true)}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm text-white"
        >
          Add Address
        </button>
      </div>

      {addresses.length === 0 ? (
        <p className="text-sm text-gray-600">No addresses added yet.</p>
      ) : (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <AddressCard
              key={addr.id}
              address={{
                label: addr.label,
                name: addr.fullName,
                phone: addr.phoneNumber,
                address: `${addr.addressLine}, ${addr.city}, ${addr.state} - ${addr.postalCode}`,
                isDefault: addr.isDefault,
              }}
            />
          ))}
        </div>
      )}

      {showForm && <AddressForm onClose={() => setShowForm(false)} />}
    </div>
  );
};

export default Addresses;
