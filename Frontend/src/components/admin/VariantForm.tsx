import React, { useEffect } from "react";

/* ---------- Types ---------- */

export interface ProductVariantInput {
  metalId: string;
  purityId: string;
  weightInGrams: number;
  makingChargePerGram: number;
}

interface Metal {
  id: string;
  name: string;
}

interface Purity {
  id: string;
  name: string;
}

interface VariantFormProps {
  index: number;
  variant: ProductVariantInput;

  metals: Metal[];
  puritiesByMetal: Record<string, Purity[]>;
  loadPurities: (metalId: string) => Promise<void>;

  onChange: (index: number, updated: ProductVariantInput) => void;
  onRemove: (index: number) => void;
}

/* ---------- Component ---------- */

export default function VariantForm({
  index,
  variant,
  metals,
  puritiesByMetal,
  loadPurities,
  onChange,
  onRemove,
}: VariantFormProps) {
  /* ---------- Handlers ---------- */

  async function handleMetalChange(metalId: string) {
    const metal = metals.find((m) => m.id === metalId);

    await loadPurities(metalId);

    const purities = puritiesByMetal[metalId] || [];

    // ✅ Auto-select 24K for Gold
    let defaultPurityId = "";
    if (metal?.name.toLowerCase() === "gold") {
      const gold24 = purities.find((p) => p.name.toLowerCase().includes("24"));
      if (gold24) defaultPurityId = gold24.id;
    }

    onChange(index, {
      ...variant,
      metalId,
      purityId: defaultPurityId,
    });
  }

  /* ---------- Render ---------- */

  const availablePurities =
    variant.metalId && puritiesByMetal[variant.metalId]
      ? puritiesByMetal[variant.metalId]
      : [];

  return (
    <div className="border rounded p-4 mb-4 bg-gray-50">
      <div className="grid grid-cols-2 gap-4 mb-3">
        {/* Metal */}
        <select
          className="border p-2 rounded"
          value={variant.metalId}
          onChange={(e) => handleMetalChange(e.target.value)}
        >
          <option value="">Select metal</option>
          {metals.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {/* Purity */}
        <select
          className="border p-2 rounded"
          value={variant.purityId}
          disabled={!variant.metalId}
          onChange={(e) =>
            onChange(index, {
              ...variant,
              purityId: e.target.value,
            })
          }
        >
          <option value="">
            {variant.metalId ? "Select purity" : "Select metal first"}
          </option>

          {availablePurities.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-3">
        {/* Weight */}
        <div>
          <label className="text-sm text-gray-600">Weight (grams)</label>
          <input
            type="number"
            step="0.01"
            className="border p-2 w-full rounded"
            value={variant.weightInGrams}
            onChange={(e) =>
              onChange(index, {
                ...variant,
                weightInGrams: Number(e.target.value),
              })
            }
          />
        </div>

        {/* Making Charge */}
        <div>
          <label className="text-sm text-gray-600">Making charge / gram</label>
          <input
            type="number"
            step="0.01"
            className="border p-2 w-full rounded"
            value={variant.makingChargePerGram}
            onChange={(e) =>
              onChange(index, {
                ...variant,
                makingChargePerGram: Number(e.target.value),
              })
            }
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => onRemove(index)}
        className="text-red-600 text-sm underline"
      >
        Remove variant
      </button>
    </div>
  );
}
