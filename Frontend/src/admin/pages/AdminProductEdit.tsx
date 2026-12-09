import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminProductDetail,
  updateProduct,
  getAdminCategories,
  type AdminProductDetail,
} from "../services/adminProductApi";
import VariantEditor from "../components/VariantEditor";

export default function AdminProductEdit() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<AdminProductDetail | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // edit state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [hsnCode, setHsnCode] = useState("");


  useEffect(() => {
    if (!productId) return;
    Promise.all([
      getAdminProductDetail(productId),
      getAdminCategories(),
    ]).then(([p, cats]) => {
      setProduct(p);
      setCategories(cats);
      setName(p.name);
      setDescription(p.description);
      setCategoryId(p.categoryId);
      setHsnCode(p.hsnCode || "");
    }).catch(() => {}).finally(() => setLoading(false));
  }, [productId]);

  // After a variant is added, edited or deleted: fresh variants and prices (keeps unsaved product details)
  const reloadVariants = useCallback(async () => {
    if (!productId) return;
    const p = await getAdminProductDetail(productId);
    setProduct((prev) => (prev ? { ...prev, variants: p.variants } : p));
  }, [productId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveProduct = async () => {
    if (!productId) return;
    setSaving(true);
    try {
      await updateProduct(productId, { name, description, categoryId, hsnCode });
      showToast("Product updated ✓");
    } catch {
      showToast("Failed to update product");
    } finally {
      setSaving(false);
    }
  };


  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-24" />
        ))}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6 text-center text-gray-500">Product not found.</div>
    );
  }

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/admin/products")} className="text-gray-400 hover:text-gray-600">
          ← Back
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Edit Product</h1>
          <p className="text-sm text-gray-500">{product.name}</p>
        </div>
      </div>

      {/* Product images preview */}
      {product.images.length > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-800 mb-3">Images</h2>
          <div className="flex gap-3 flex-wrap">
            {product.images.map((img) => (
              <div key={img.id} className="relative">
                <img
                  src={img.url}
                  alt=""
                  className="w-20 h-20 rounded-lg object-cover border"
                />
                {img.isPrimary && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] rounded-full px-1.5 py-0.5">
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product details */}
      <div className="bg-white rounded-xl border p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Product Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Category *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">HSN Code</label>
            <input
              value={hsnCode}
              onChange={(e) => setHsnCode(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
          />
        </div>

        <button
          onClick={handleSaveProduct}
          disabled={saving}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
        >
          {saving ? "Saving…" : "Save Product"}
        </button>
      </div>

      {/* Variants */}
      <VariantEditor productId={product.id} variants={product.variants} onChanged={reloadVariants} toast={showToast} />
    </div>
  );
}
