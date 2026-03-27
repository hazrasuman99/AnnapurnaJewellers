import { useEffect, useRef, useState } from "react";
import VariantForm, {
  ProductVariantInput,
} from "../../components/admin/VariantForm";

/* ---------- Types ---------- */

interface ProductInput {
  name: string;
  description: string;
  categoryId: string;
  hsnCode?: string; // goods (jewellery)
  sacCode?: string; // services (repair etc.)
}

interface Category {
  id: string;
  name: string;
}

interface Metal {
  id: string;
  name: string;
  hsnCode?: string; // goods (jewellery)
  sacCode?: string; // services (repair etc.)
}

interface Purity {
  id: string;
  name: string;
}

interface ImageDraft {
  file: File;
  previewUrl: string;
  isPrimary: boolean;
}

const API_BASE = "http://localhost:5001";

/* ---------- Component ---------- */

export default function CreateProduct() {
  /* ---------- Master data ---------- */

  const [categories, setCategories] = useState<Category[]>([]);
  const [metals, setMetals] = useState<Metal[]>([]);
  const [puritiesByMetal, setPuritiesByMetal] = useState<
    Record<string, Purity[]>
  >({});

  /* ---------- Product state ---------- */

  const [product, setProduct] = useState<ProductInput>({
    name: "",
    description: "",
    categoryId: "",
    hsnCode: "",
    sacCode: "",
  });

  const [variants, setVariants] = useState<ProductVariantInput[]>([]);
  const [images, setImages] = useState<ImageDraft[]>([]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /* ---------- Fetch master data ---------- */

  useEffect(() => {
    fetch(`${API_BASE}/api/master/categories`)
      .then((r) => r.json())
      .then((data: Category[]) => setCategories(data));

    fetch(`${API_BASE}/api/master/metals`)
      .then((r) => r.json())
      .then((data: Metal[]) => setMetals(data));
  }, []);

  async function loadPurities(metalId: string) {
    if (puritiesByMetal[metalId]) return;

    const res = await fetch(
      `${API_BASE}/api/master/metals/${metalId}/purities`,
    );
    const data: Purity[] = await res.json();

    setPuritiesByMetal((prev) => ({
      ...prev,
      [metalId]: data,
    }));
  }

  /* ---------- Guards ---------- */

  const canAddVariant =
    product.name.trim() && product.description.trim() && product.categoryId;

  /* ---------- Variant handlers ---------- */

  function addVariant() {
    if (!canAddVariant) {
      setError("Fill product name, description and category first");
      return;
    }

    setError("");
    // inside addVariant()

    setVariants((prev) => [
      ...prev,
      {
        metalId: "",
        purityId: "",
        weightInGrams: 0,
        makingChargePerGram: 0,
        purchaseIntent: 0, // DEFAULT = Direct
      },
    ]);
  }

  function updateVariant(index: number, updated: ProductVariantInput) {
    setVariants((prev) => {
      const copy = [...prev];
      copy[index] = updated;
      return copy;
    });
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  /* ---------- Image handlers ---------- */

  function handleImagesSelected(files: FileList | null) {
    if (!files) return;

    const newImages: ImageDraft[] = Array.from(files).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      isPrimary: false,
    }));

    setImages((prev) => {
      if (!prev.some((i) => i.isPrimary) && newImages.length > 0) {
        newImages[0].isPrimary = true;
      }
      return [...prev, ...newImages];
    });
  }

  function setPrimaryImage(index: number) {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      })),
    );
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const removedWasPrimary = prev[index].isPrimary;
      const updated = prev.filter((_, i) => i !== index);

      if (removedWasPrimary && updated.length > 0) {
        updated[0].isPrimary = true;
      }

      return updated;
    });
  }

  /* ---------- Submit ---------- */

  async function handleSubmit() {
    setError("");
    setSuccess("");

    if (!product.name || !product.description || !product.categoryId) {
      setError("Product details are incomplete");
      return;
    }

    if (variants.length === 0) {
      setError("Add at least one variant");
      return;
    }

    if (images.length === 0) {
      setError("Add at least one product image");
      return;
    }

    try {
      setSubmitting(true);

      const token = localStorage.getItem("token");
      if (!token) {
        setError("Admin not logged in");
        return;
      }

      const formData = new FormData();
      formData.append("product", JSON.stringify(product));
      formData.append("variants", JSON.stringify(variants));
      images.forEach((img) => {
        formData.append("images", img.file);
        formData.append("isPrimary", String(img.isPrimary));
      });

      const res = await fetch(`${API_BASE}/api/admin/products`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) throw new Error(await res.text());

      setSuccess("✅ Product created successfully");
      setProduct({ name: "", description: "", categoryId: "" });
      setVariants([]);
      setImages([]);
    } catch (e) {
      if (e instanceof Error) setError(e.message);
      else setError("Failed to create product");
    } finally {
      setSubmitting(false);
    }
  }

  /* ---------- Render ---------- */

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-yellow-700 mb-6">
        Create Product
      </h1>

      {/* Product Info */}
      <div className="space-y-4 mb-8">
        <input
          className="border p-2 w-full rounded"
          placeholder="Product name"
          value={product.name}
          onChange={(e) => setProduct({ ...product, name: e.target.value })}
        />

        <textarea
          className="border p-2 w-full rounded"
          placeholder="Description"
          value={product.description}
          onChange={(e) =>
            setProduct({ ...product, description: e.target.value })
          }
        />

        <select
          className="border p-2 w-full rounded"
          value={product.categoryId}
          onChange={(e) =>
            setProduct({ ...product, categoryId: e.target.value })
          }
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          className="border p-2 w-full rounded"
          placeholder="HSN Code (e.g. 7113 for jewellery)"
          value={product.hsnCode}
          onChange={(e) => setProduct({ ...product, hsnCode: e.target.value })}
        />

        <input
          className="border p-2 w-full rounded"
          placeholder="SAC Code (only for services, optional)"
          value={product.sacCode}
          onChange={(e) => setProduct({ ...product, sacCode: e.target.value })}
        />
      </div>

      {/* Variants */}
      <div className="mb-8">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-semibold">Variants</h2>
          <button
            type="button"
            onClick={addVariant}
            className="bg-yellow-600 text-white px-4 py-2 rounded"
          >
            + Add Variant
          </button>
        </div>

        {variants.map((v, i) => (
          <VariantForm
            key={i}
            index={i}
            variant={v}
            metals={metals}
            puritiesByMetal={puritiesByMetal}
            loadPurities={loadPurities}
            onChange={updateVariant}
            onRemove={removeVariant}
          />
        ))}
      </div>

      {/* Images */}
      <div className="mb-8">
        <label className="bg-gray-200 px-4 py-2 rounded cursor-pointer">
          Select Images
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImagesSelected(e.target.files)}
          />
        </label>

        {images.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mt-4">
            {images.map((img, i) => (
              <div key={i} className="relative border rounded p-2">
                <img
                  src={img.previewUrl}
                  className={`h-24 w-full object-cover rounded ${
                    img.isPrimary ? "ring-2 ring-yellow-500" : ""
                  }`}
                />

                {/* ⭐ Primary toggle */}
                <button
                  type="button"
                  onClick={() => setPrimaryImage(i)}
                  className="absolute bottom-1 left-1 bg-white text-xs px-2 py-1 rounded shadow"
                >
                  {img.isPrimary ? "Primary" : "Set Primary"}
                </button>

                {/* ❌ Remove */}
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-red-600 text-white text-xs px-2 py-1 rounded"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="bg-yellow-700 text-white px-6 py-3 rounded"
      >
        {submitting ? "Creating..." : "Create Product"}
      </button>

      {error && <p className="text-red-600 mt-4">{error}</p>}
      {success && <p className="text-green-600 mt-4">{success}</p>}
    </div>
  );
}
