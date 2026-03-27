export type CartItem = {
  id: string;            // ProductVariantId
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;

  meta: {
    metal: string;
    purity: string;
    weight: number;
    purchaseIntent: number;
  };
};
