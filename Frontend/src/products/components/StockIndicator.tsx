interface Props {
  availableQuantity: number;
  isMadeToOrder: boolean;
  lowStockThreshold: number;
}

export default function StockIndicator({ availableQuantity, isMadeToOrder, lowStockThreshold }: Props) {
  if (isMadeToOrder) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-blue-700 font-medium">
        <span className="h-2 w-2 rounded-full bg-blue-400 inline-block" />
        Made to Order
      </span>
    );
  }
  if (availableQuantity <= 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
        <span className="h-2 w-2 rounded-full bg-red-400 inline-block" />
        Out of Stock
      </span>
    );
  }
  if (availableQuantity <= lowStockThreshold) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-orange-600 font-medium">
        <span className="h-2 w-2 rounded-full bg-orange-400 inline-block" />
        Only {availableQuantity} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-green-700 font-medium">
      <span className="h-2 w-2 rounded-full bg-green-400 inline-block" />
      In Stock
    </span>
  );
}
