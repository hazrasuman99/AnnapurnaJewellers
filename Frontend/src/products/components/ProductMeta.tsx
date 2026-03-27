import { Product } from "../types/product";

const ProductMeta = ({ product }: { product: Product }) => {
  return (
    <div className="mt-4 space-y-1 text-sm text-gray-600">
      <p>Jewellery Type: {product.jewelleryType}</p>
      <p>Metal: {product.metalType}</p>
      {product.purity && <p>Purity: {product.purity}</p>}
      {product.stoneType && <p>Stone: {product.stoneType}</p>}
    </div>
  );
};

export default ProductMeta;
