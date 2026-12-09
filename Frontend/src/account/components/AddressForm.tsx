import { useState } from "react";
import { addAddress, updateAddress } from "../services/accountApi";
import { Address, AddressInput } from "../types/address";

interface Props {
  onClose: () => void;
  onSaved: (address: Address) => void;
  initial?: Address; // present when editing
}

const INDIA_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra & Nagar Haveli and Daman & Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const LABEL_OPTIONS = ["Home", "Work", "Other"];

const AddressForm = ({ onClose, onSaved, initial }: Props) => {
  const isEdit = !!initial;

  const [form, setForm] = useState<AddressInput>({
    label: initial?.label ?? "Home",
    recipientName: initial?.recipientName ?? "",
    recipientPhone: initial?.recipientPhone ?? "",
    addressLine1: initial?.addressLine1 ?? "",
    addressLine2: initial?.addressLine2 ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "West Bengal",
    postalCode: initial?.postalCode ?? "",
    country: initial?.country ?? "India",
    isDefaultShipping: initial?.isDefaultShipping ?? false,
    isDefaultBilling: initial?.isDefaultBilling ?? false,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof AddressInput, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      let saved: Address;
      if (isEdit && initial) {
        saved = await updateAddress(initial.id, form);
      } else {
        saved = await addAddress(form);
      }
      onSaved(saved);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save address";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="mb-5 text-lg font-semibold text-gray-900">
          {isEdit ? "Edit Address" : "Add New Address"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Label */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Address Label
            </label>
            <div className="flex gap-2">
              {LABEL_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => set("label", opt)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    form.label === opt
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-300 text-gray-600 hover:border-gray-500"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Recipient Name */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Recipient Name *
            </label>
            <input
              required
              value={form.recipientName}
              onChange={(e) => set("recipientName", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              placeholder="Full name of recipient"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Phone Number *
            </label>
            <input
              required
              type="tel"
              value={form.recipientPhone}
              onChange={(e) => set("recipientPhone", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              placeholder="10-digit mobile number"
            />
          </div>

          {/* Address Line 1 */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Address Line 1 *
            </label>
            <input
              required
              value={form.addressLine1}
              onChange={(e) => set("addressLine1", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              placeholder="House/flat number, street name"
            />
          </div>

          {/* Address Line 2 */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Address Line 2{" "}
              <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              value={form.addressLine2 ?? ""}
              onChange={(e) => set("addressLine2", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              placeholder="Landmark, area, locality"
            />
          </div>

          {/* City + Pincode */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                City *
              </label>
              <input
                required
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                placeholder="City"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Pincode *
              </label>
              <input
                required
                value={form.postalCode}
                onChange={(e) => set("postalCode", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                placeholder="6-digit pincode"
                maxLength={6}
              />
            </div>
          </div>

          {/* State */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              State *
            </label>
            <select
              required
              value={form.state}
              onChange={(e) => set("state", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none bg-white"
            >
              {INDIA_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Default flags */}
          <div className="space-y-2 rounded-lg bg-gray-50 p-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDefaultShipping ?? false}
                onChange={(e) => set("isDefaultShipping", e.target.checked)}
                className="accent-gray-900"
              />
              <span className="text-sm text-gray-700">
                Set as default shipping address
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDefaultBilling ?? false}
                onChange={(e) => set("isDefaultBilling", e.target.checked)}
                className="accent-gray-900"
              />
              <span className="text-sm text-gray-700">
                Set as default billing address
              </span>
            </label>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gray-900 px-5 py-2 text-sm text-white hover:bg-black disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving…" : isEdit ? "Update Address" : "Save Address"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressForm;
