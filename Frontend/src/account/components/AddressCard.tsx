type AddressCardModel = {
  label: string;
  name: string;
  phone: string;
  address: string;
  isDefault: boolean;
};

const AddressCard = ({ address }: { address: AddressCardModel }) => {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {address.label}
            {address.isDefault && (
              <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                Default
              </span>
            )}
          </p>

          <p className="mt-1 text-sm text-gray-700">
            {address.name} • {address.phone}
          </p>

          <p className="mt-1 text-sm text-gray-600">{address.address}</p>
        </div>

        <button className="text-sm text-gray-600 hover:text-gray-900">
          Edit
        </button>
      </div>
    </div>
  );
};

export default AddressCard;
