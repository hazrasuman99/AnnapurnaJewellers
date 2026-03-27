const AddressForm = ({ onClose }: { onClose: () => void }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-lg bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Add Address
        </h2>

        <form className="space-y-4">
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="Full Name"
          />
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="Phone Number"
          />
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="Address Line"
          />
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="City"
          />
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="State"
          />
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder="Pincode"
          />

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-gray-900 px-4 py-2 text-sm text-white"
            >
              Save Address
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressForm;
