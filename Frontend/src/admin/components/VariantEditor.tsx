import { useEffect, useState } from "react";
import {
  addVariant,
  deleteVariant,
  errorText,
  getMetals,
  getPurities,
  updateVariant,
  updateVariantStock,
  type AdminVariant,
  type VariantInput,
} from "../services/adminProductApi";

type Option = { id: string; name: string };

/** Form values for one variant (strings so fields can be cleared while typing). */
interface Draft {
  metalId: string;
  purityId: string;
  weight: string;
  wastage: string;
  making: string;
  stock: string;
  purchaseIntent: 0 | 1;
}

const fromVariant = (v: AdminVariant): Draft => ({
  metalId: v.metalId,
  purityId: v.purityId,
  weight: String(v.grossWeight),
  wastage: String(v.wastagePercent),
  making: String(v.makingChargeValue),
  stock: String(v.stockQuantity),
  purchaseIntent: v.purchaseIntent === 1 ? 1 : 0,
});

/** "12 diamonds (1.2 ct), 3 gemstones", or "" for plain metal. */
const stones = (v: AdminVariant) =>
  [
    v.diamondCount ? `${v.diamondCount} diamond${v.diamondCount > 1 ? "s" : ""} (${v.diamondCarats} ct)` : "",
    v.gemstoneCount ? `${v.gemstoneCount} gemstone${v.gemstoneCount > 1 ? "s" : ""}` : "",
  ].filter(Boolean).join(", ");

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const field =
  "w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500";

/** Checks a draft and turns it into what the server takes, or returns a message to show. */
function toInput(d: Draft): VariantInput | string {
  const weight = Number(d.weight), wastage = Number(d.wastage), making = Number(d.making), stock = Number(d.stock);
  if (!d.purityId) return "Choose a metal and purity.";
  if (!(weight > 0)) return "Weight must be more than 0 g.";
  if (!(wastage >= 0 && wastage <= 100)) return "Wastage must be between 0 and 100%.";
  if (!(making >= 0)) return "Making charge can't be negative.";
  if (!(stock >= 0) || !Number.isInteger(stock)) return "Stock must be a whole number.";
  return { metalPurityId: d.purityId, weightInGrams: weight, wastagePercentage: wastage, makingChargePerGram: making, purchaseIntent: d.purchaseIntent };
}

/** Metal → purity pickers; purities load for the chosen metal. */
function MetalPurity({ metals, draft, onChange }: { metals: Option[]; draft: Draft; onChange: (d: Partial<Draft>) => void }) {
  const [purities, setPurities] = useState<Option[]>([]);
  useEffect(() => {
    if (!draft.metalId) { setPurities([]); return; }
    getPurities(draft.metalId).then(setPurities).catch(() => setPurities([]));
  }, [draft.metalId]);
  return (
    <>
      <div>
        <label className="block text-xs text-gray-500 mb-1">Metal</label>
        <select className={field} value={draft.metalId} onChange={(e) => onChange({ metalId: e.target.value, purityId: "" })}>
          <option value="">Choose…</option>
          {metals.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs text-gray-500 mb-1">Purity</label>
        <select className={field} value={draft.purityId} onChange={(e) => onChange({ purityId: e.target.value })} disabled={!draft.metalId}>
          <option value="">Choose…</option>
          {purities.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
    </>
  );
}

function Fields({ metals, draft, onChange }: { metals: Option[]; draft: Draft; onChange: (d: Partial<Draft>) => void }) {
  const num = (key: keyof Draft, label: string, step = "0.01") => (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      <input type="number" min={0} step={step} className={field} value={draft[key] as string} onChange={(e) => onChange({ [key]: e.target.value } as Partial<Draft>)} />
    </div>
  );
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <MetalPurity metals={metals} draft={draft} onChange={onChange} />
      {num("weight", "Weight (g)", "0.001")}
      {num("wastage", "Wastage %")}
      {num("making", "Making charge / g (₹)")}
      {num("stock", "Stock qty", "1")}
      <div className="col-span-2">
        <label className="block text-xs text-gray-500 mb-1">How customers buy it</label>
        <select className={field} value={draft.purchaseIntent} onChange={(e) => onChange({ purchaseIntent: e.target.value === "1" ? 1 : 0 })}>
          <option value={0}>Buy directly</option>
          <option value={1}>We confirm before processing</option>
        </select>
      </div>
    </div>
  );
}

/**
 * Admin: every variant of a product (e.g. 18K and 14K of the same design) can be edited, added or removed.
 * Prices are recalculated by the server at today's rate after each save.
 */
export default function VariantEditor({
  productId,
  variants,
  onChanged,
  toast,
}: {
  productId: string;
  variants: AdminVariant[];
  onChanged: () => Promise<void> | void;
  toast: (msg: string) => void;
}) {
  const [metals, setMetals] = useState<Option[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState<Draft | null>(null);
  // The variant the new one was started from: its diamonds and gemstones are copied
  const [copyFrom, setCopyFrom] = useState<AdminVariant | null>(null);

  useEffect(() => { getMetals().then(setMetals).catch(() => {}); }, []);
  useEffect(() => { setDrafts(Object.fromEntries(variants.map((v) => [v.id, fromVariant(v)]))); }, [variants]);

  const patch = (id: string, d: Partial<Draft>) => setDrafts((p) => ({ ...p, [id]: { ...p[id], ...d } }));

  const save = async (v: AdminVariant) => {
    const d = drafts[v.id];
    const input = toInput(d);
    if (typeof input === "string") return toast(input);
    setBusy(v.id);
    try {
      const { finalPrice } = await updateVariant(productId, v.id, input);
      if (Number(d.stock) !== v.stockQuantity) await updateVariantStock(productId, v.id, Number(d.stock));
      toast(`Variant saved ✓ New price ${inr(finalPrice)}`);
      await onChanged();
    } catch (e) {
      toast(errorText(e, "Couldn't save the variant"));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (v: AdminVariant) => {
    if (!window.confirm(`Delete the ${v.metalName} ${v.purityName} variant? Customers will no longer be able to buy it.`)) return;
    setBusy(v.id);
    try {
      await deleteVariant(productId, v.id);
      toast("Variant deleted");
      await onChanged();
    } catch (e) {
      toast(errorText(e, "Couldn't delete the variant"));
    } finally {
      setBusy(null);
    }
  };

  const startAdd = () => {
    // Start from the first variant's metal and numbers: usually only the purity (and weight) changes
    const base = variants[0];
    setCopyFrom(base ?? null);
    setAdding(
      base
        ? { ...fromVariant(base), purityId: "", stock: "0" }
        : { metalId: "", purityId: "", weight: "", wastage: "0", making: "0", stock: "0", purchaseIntent: 0 },
    );
  };

  const create = async () => {
    if (!adding) return;
    const input = toInput(adding);
    if (typeof input === "string") return toast(input);
    if (variants.some((v) => v.purityId === adding.purityId && v.grossWeight === input.weightInGrams))
      return toast("A variant with this purity and weight already exists.");
    setBusy("new");
    try {
      const { id, finalPrice } = await addVariant(productId, { ...input, copyStonesFromVariantId: copyFrom?.id });
      if (Number(adding.stock) > 0) await updateVariantStock(productId, id, Number(adding.stock));
      toast(`Variant added ✓ Price ${inr(finalPrice)}`);
      setAdding(null);
      await onChanged();
    } catch (e) {
      toast(errorText(e, "Couldn't add the variant"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="bg-white rounded-xl border p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-gray-800">Variants ({variants.length})</h2>
        {!adding && (
          <button type="button" onClick={startAdd} className="rounded-lg border border-amber-600 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50">
            + Add variant
          </button>
        )}
      </div>

      {adding && (
        <div className="rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 space-y-3">
          <p className="text-sm font-medium text-gray-900">New variant</p>
          {copyFrom && stones(copyFrom) && (
            <p className="text-xs text-gray-600">
              Same stones as the {copyFrom.metalName} {copyFrom.purityName} variant: {stones(copyFrom)}. Only the metal changes.
            </p>
          )}
          <Fields metals={metals} draft={adding} onChange={(d) => setAdding((a) => (a ? { ...a, ...d } : a))} />
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setAdding(null)} className="rounded-lg border px-3 py-1.5 text-xs">Cancel</button>
            <button type="button" onClick={create} disabled={busy === "new"} className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50">
              {busy === "new" ? "Adding…" : "Add variant"}
            </button>
          </div>
        </div>
      )}

      {variants.length === 0 && !adding && <p className="text-sm text-gray-400">No variants yet. Add one so customers can buy this design.</p>}

      {variants.map((v) => {
        const d = drafts[v.id];
        if (!d) return null;
        return (
          <div key={v.id} className="rounded-lg border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm text-gray-900">{v.metalName} · {v.purityName}</p>
                <p className="text-xs text-gray-500">
                  Today's price {inr(v.finalPrice)}
                  {stones(v) ? ` · ${stones(v)}` : ""}
                  {v.hallmarkNumber ? ` · HUID ${v.hallmarkNumber}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(v)}
                disabled={busy === v.id || variants.length <= 1}
                title={variants.length <= 1 ? "A product needs at least one variant" : "Delete this variant"}
                className="text-xs text-red-600 hover:underline disabled:text-gray-300 disabled:no-underline"
              >
                Delete
              </button>
            </div>
            <Fields metals={metals} draft={d} onChange={(x) => patch(v.id, x)} />
            <div className="flex justify-end">
              <button type="button" onClick={() => save(v)} disabled={busy === v.id} className="rounded-lg bg-gray-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-50">
                {busy === v.id ? "Saving…" : "Save variant"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
