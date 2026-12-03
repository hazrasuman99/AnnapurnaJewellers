const OrderItemRow = ({ item }: { item: any }) => {
  return (
    <div className="flex justify-between px-4 py-3 text-sm">
      <div>
        <p className="font-medium text-gray-900">{item.productName}</p>
        <p className="text-gray-600">
          {item.jewelleryType} • {item.metalType}
          {item.stoneType && ` • ${item.stoneType}`}
        </p>
      </div>

      <div className="font-medium text-gray-900">
        ₹{item.itemTotal.toLocaleString("en-IN")}
      </div>
    </div>
  );
};

export default OrderItemRow;
