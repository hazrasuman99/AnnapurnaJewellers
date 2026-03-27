const OrderAddressBlock = ({ address }: { address: any }) => {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-gray-700">
        Delivery Address
      </h2>

      <div className="rounded-lg border bg-white p-4 text-sm text-gray-700">
        <p className="font-medium text-gray-900">{address.recipientName}</p>
        <p>{address.phone}</p>
        <p className="mt-2">
          {address.addressLine1}, {address.city}
        </p>
        <p>
          {address.state} - {address.postalCode}
        </p>
      </div>
    </div>
  );
};

export default OrderAddressBlock;
