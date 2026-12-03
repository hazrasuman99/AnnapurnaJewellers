export type Product = {
  id: string;
  name: string;
  jewelleryType: string;   // Ring, Necklace, etc
  metalType: string;       // Gold, Silver
  purity?: string;         // 22K, 18K
  stoneType?: string;      // Diamond, Ruby
  price: number;
  imageUrl: string;
};
