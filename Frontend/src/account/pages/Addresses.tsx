import { useEffect, useState } from "react";
import AddressCard from "../components/AddressCard";
import AddressForm from "../components/AddressForm";
import { getAddresses, deleteAddress } from "../services/accountApi";
import { Address } from "../types/address";

const Addresses = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Address | undefined>();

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

  useEffect(() => {
    load();
  }, []);

  const handleSaved = (saved: Address) => {
    setAddresses((prev) => {
      const idx = prev.findIndex((a) => a.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [...prev, saved];
    });
    setEditTarget(undefined);
    setShowForm(false);
  };

  const handleEdit = (addr: Address) => {
    setEditTarget(addr);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remove this address?")) return;
    try {
      await deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch {
      alert("Failed to delete address. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-lg border border-gray-200 bg-white p-4 h-24"
          />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">
          Saved Addresses
        </h1>

        <button
          onClick={() => {
            setEditTarget(undefined);
            setShowForm(true);
          }}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-black transition-colors"
        >
          + Add Address
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center">
          <p className="text-sm text-gray-500 mb-3">
            No delivery addresses saved yet.
          </p>
          <button
            onClick={() => {
              setEditTarget(undefined);
              setShowForm(true);
            }}
            className="text-sm font-medium text-gray-900 underline underline-offset-2"
          >
            Add your first address
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => (
            <AddressCard
              key={addr.id}
              address={addr}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showForm && (
        <AddressForm
          onClose={() => {
            setShowForm(false);
            setEditTarget(undefined);
          }}
          onSaved={handleSaved}
          initial={editTarget}
        />
      )}
    </div>
  );
};

export default Addresses;
