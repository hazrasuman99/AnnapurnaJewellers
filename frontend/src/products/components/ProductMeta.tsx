import { ProductDetails } from "../../services/productApi";

const ProductMeta = ({ product }: { product: Pick<ProductDetails, "category"> }) => {
  return (
    <div className="mt-4 space-y-1 text-sm text-gray-600">
      <p>Category: {product.category}</p>
    </div>
  );
};

export default ProductMeta;
