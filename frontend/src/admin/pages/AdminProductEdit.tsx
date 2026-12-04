import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminProductDetail,
  updateProduct,
  updateVariantStock,
  updateVariantMakingCharge,
  getAdminCategories,
  type AdminProductDetail,
  type AdminVariant,
} from "../services/adminProductApi";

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

  // variant edit
  const [stockEdits, setStockEdits] = useState<Record<string, number>>({});
  const [mcEdits, setMcEdits] = useState<Record<string, { type: string; value: number }>>({});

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
      const stocks: Record<string, number> = {};
      const mcs: Record<string, { type: string; value: number }> = {};
      p.variants.forEach((v) => {
        stocks[v.id] = v.stockQuantity;
        mcs[v.id] = { type: v.makingChargeType, value: v.makingChargeValue };
      });
      setStockEdits(stocks);
      setMcEdits(mcs);
    }).catch(() => {}).finally(() => setLoading(false));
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

  const handleSaveVariant = async (v: AdminVariant) => {
    if (!productId) return;
    try {
      await Promise.all([
        updateVariantStock(productId, v.id, stockEdits[v.id] ?? v.stockQuantity),
        updateVariantMakingCharge(productId, v.id, {
          makingChargeType: mcEdits[v.id]?.type ?? v.makingChargeType,
          makingChargeValue: mcEdits[v.id]?.value ?? v.makingChargeValue,
        }),
      ]);
      showToast(`${v.metalName} ${v.purityName} variant saved ✓`);
    } catch {
      showToast("Failed to save variant");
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
      <div className="bg-white rounded-xl border p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Variants ({product.variants.length})</h2>

        {product.variants.length === 0 ? (
          <p className="text-sm text-gray-400">No variants configured.</p>
        ) : (
          <div className="space-y-4">
            {product.variants.map((v) => (
              <div key={v.id} className="rounded-lg border border-gray-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-gray-900">
                      {v.metalName} · {v.purityName}
                    </p>
                    <p className="text-xs text-gray-500">
                      Gross {v.grossWeight}g · Net {v.netWeight}g · Wastage {v.wastagePercent}%
                      {v.hallmarkNumber ? ` · HM: ${v.hallmarkNumber}` : ""}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      v.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {v.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Stock Qty</label>
                    <input
                      type="number"
                      min={0}
                      value={stockEdits[v.id] ?? v.stockQuantity}
                      onChange={(e) =>
                        setStockEdits((prev) => ({ ...prev, [v.id]: Number(e.target.value) }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Making Charge Type</label>
                    <select
                      value={mcEdits[v.id]?.type ?? v.makingChargeType}
                      onChange={(e) =>
                        setMcEdits((prev) => ({
                          ...prev,
                          [v.id]: { ...prev[v.id], type: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="PerGram">Per Gram</option>
                      <option value="Percent">Percent</option>
                      <option value="Fixed">Fixed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Making Charge Value</label>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={mcEdits[v.id]?.value ?? v.makingChargeValue}
                      onChange={(e) =>
                        setMcEdits((prev) => ({
                          ...prev,
                          [v.id]: { ...prev[v.id], value: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => handleSaveVariant(v)}
                      className="w-full rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-700 transition"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
