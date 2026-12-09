export type CartItem = {
  id: string;            // ProductVariantId
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;

  /** Per-unit GST split from the price engine (PRD FR-13-05). Optional for older carts. */
  gst?: {
    metal: number;   // 3% on metal + wastage
    making: number;  // 5% on making charges
  };

  meta: {
    metal: string;
    purity: string;
    weight: number;
    purchaseIntent: number;
  };
};
