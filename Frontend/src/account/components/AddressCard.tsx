import { Address } from "../types/address";

interface Props {
  address: Address;
  onEdit?: (address: Address) => void;
  onDelete?: (id: string) => void | Promise<void>;
}

const AddressCard = ({ address, onEdit, onDelete }: Props) => {
  const line2 = address.addressLine2 ? `, ${address.addressLine2}` : "";
  const fullAddr = `${address.addressLine1}${line2}, ${address.city}, ${address.state} – ${address.postalCode}`;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {address.label && (
              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs uppercase tracking-wide text-gray-500 font-medium">
                {address.label}
              </span>
            )}
            {address.isDefaultShipping && (
              <span className="rounded bg-green-50 px-2 py-0.5 text-xs text-green-700 font-medium">
                Default Shipping
              </span>
            )}
            {address.isDefaultBilling && (
              <span className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700 font-medium">
                Default Billing
              </span>
            )}
          </div>

          <p className="mt-1.5 text-sm font-medium text-gray-900">
            {address.recipientName}
          </p>
          <p className="mt-0.5 text-sm text-gray-600">{fullAddr}</p>
          <p className="mt-0.5 text-sm text-gray-500">{address.recipientPhone}</p>
        </div>

        <div className="flex flex-col gap-2 shrink-0">
          {onEdit && (
            <button
              onClick={() => onEdit(address)}
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(address.id)}
              className="text-sm text-red-500 hover:text-red-700 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddressCard;
