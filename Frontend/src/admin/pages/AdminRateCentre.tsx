import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DIAMOND_CLARITIES,
  DIAMOND_COLORS,
  DIAMOND_CUTS,
  GEMSTONE_QUALITIES,
  GEMSTONE_SUGGESTIONS,
  GEMSTONE_UNITS,
  addPurity,
  errorMessage,
  getDiamondRates,
  getGemstoneRates,
  getMetalRates,
  getMetals,
  updateMetalRate,
  upsertDiamondRate,
  upsertGemstoneRate,
  type DiamondRate,
  type GemstoneRate,
  type Metal,
  type MetalRateSummary,
} from "../services/rateCentreApi";

/**
 * Rate Centre — PRD MOD-14 (gold & silver), MOD-15 (diamond 4Cs), MOD-16 (gemstones).
 * Every rate change re-prices affected products on the server.
 */

type Tab = "gold" | "silver" | "diamond" | "gemstone";

const inr = (n: number | null | undefined) =>
  n == null ? "—" : `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "never";

type Toast = { kind: "ok" | "warn" | "err"; text: string } | null;

export default function AdminRateCentre() {
  const [tab, setTab] = useState<Tab>("gold");
  const [toast, setToast] = useState<Toast>(null);

  const notify = useCallback((t: Toast) => {
    setToast(t);
    if (t) setTimeout(() => setToast(null), t.kind === "ok" ? 3500 : 7000);
  }, []);

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "gold", label: "Gold", icon: "🟡" },
    { id: "silver", label: "Silver", icon: "⚪" },
    { id: "diamond", label: "Diamonds (4Cs)", icon: "💎" },
    { id: "gemstone", label: "Gemstones", icon: "🔴" },
  ];

  return (
    <div className="p-6 space-y-6">
      {toast && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm shadow-lg text-white ${
            toast.kind === "ok" ? "bg-gray-900" : toast.kind === "warn" ? "bg-amber-600" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold text-gray-900">Rate Centre</h1>
        <p className="text-sm text-gray-500">
          Gold, silver, diamond and gemstone rates. Saving a rate re-prices every product that uses it.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-200" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === t.id
                ? "border-amber-600 text-amber-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            <span className="mr-1.5">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {(tab === "gold" || tab === "silver") && (
        <MetalSection key={tab} metalName={tab === "gold" ? "Gold" : "Silver"} notify={notify} />
      )}
      {tab === "diamond" && <DiamondSection notify={notify} />}
      {tab === "gemstone" && <GemstoneSection notify={notify} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Gold & Silver
// ═══════════════════════════════════════════════════════════════════════════

function MetalSection({ metalName, notify }: { metalName: "Gold" | "Silver"; notify: (t: Toast) => void }) {
  const [rates, setRates] = useState<MetalRateSummary[]>([]);
  const [metal, setMetal] = useState<Metal | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [newPurity, setNewPurity] = useState({ name: "", factor: "" });
  const [addingPurity, setAddingPurity] = useState(false);

  const isGold = metalName === "Gold";

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [all, metals] = await Promise.all([getMetalRates(), getMetals()]);
      setRates(
        all
          .filter((r) => r.metalName.toLowerCase() === metalName.toLowerCase())
          .sort((a, b) => b.purityFactor - a.purityFactor)
      );
      setMetal(metals.find((m) => m.name.toLowerCase() === metalName.toLowerCase()) ?? null);
    } catch (e) {
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [metalName]);

  useEffect(() => {
    load();
  }, [load]);

  // Gold: every purity is derived from 24K, so only the 24K rate is editable.
  const base24k = isGold ? rates.find((r) => r.purityFactor === 1) : undefined;
  const editable = isGold ? (base24k ? [base24k] : []) : rates;

  const save = async (r: MetalRateSummary) => {
    const raw = inputs[r.metalPurityId];
    const value = Number(raw);
    if (!raw || Number.isNaN(value)) return notify({ kind: "err", text: "Enter a rate per gram." });
    // PRD EC-14-02: never zero
    if (value <= 0) return notify({ kind: "err", text: "Rate cannot be zero. Please enter a valid rate." });

    // PRD FR-14-03 / EC-14-01: confirm, and confirm twice for a >10% change
    const prev = r.currentRate;
    const pct = prev ? Math.abs((value - prev) / prev) * 100 : 0;
    const scope = isGold ? "All gold purities and gold product prices" : `${metalName} ${r.purityName} product prices`;
    if (!window.confirm(`Update ${metalName} ${r.purityName} from ${inr(prev)} to ${inr(value)}/g?\n${scope} will be recalculated.`)) return;
    if (pct > 10 && !window.confirm(`This is a ${pct.toFixed(1)}% change from the current rate. Are you sure?`)) return;

    setSaving(r.metalPurityId);
    try {
      const res = await updateMetalRate(r.metalPurityId, value);
      setInputs((s) => ({ ...s, [r.metalPurityId]: "" }));
      notify(res.warning ? { kind: "warn", text: `${res.message}. ${res.warning}` } : { kind: "ok", text: `${res.message} ✓` });
      await load();
    } catch (e) {
      notify({ kind: "err", text: `Update failed: ${errorMessage(e)}` });
    } finally {
      setSaving(null);
    }
  };

  const createPurity = async () => {
    if (!metal) return;
    const name = newPurity.name.trim();
    const factor = Number(newPurity.factor);
    if (!name) return notify({ kind: "err", text: "Enter a purity name, e.g. 925." });
    if (!(factor > 0 && factor <= 1)) return notify({ kind: "err", text: "Purity factor must be between 0 and 1, e.g. 0.925." });

    setAddingPurity(true);
    try {
      await addPurity(metal.id, name, factor);
      setNewPurity({ name: "", factor: "" });
      notify({ kind: "ok", text: `${metalName} ${name} added. Set its rate below.` });
      await load();
    } catch (e) {
      notify({ kind: "err", text: `Could not add purity: ${errorMessage(e)}` });
    } finally {
      setAddingPurity(false);
    }
  };

  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-gray-100" />;
  if (loadError)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Couldn't load rates: {loadError}{" "}
        <button onClick={load} className="ml-2 underline">Retry</button>
      </div>
    );

  return (
    <div className="space-y-6">
      {/* Current rates */}
      <div className="rounded-xl border bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-semibold text-gray-800">{metalName} rates today</h2>
          {isGold && <span className="text-xs text-gray-500">22K, 18K etc. are derived from 24K × purity</span>}
        </div>

        {rates.length === 0 ? (
          <p className="text-sm text-gray-500">
            No {metalName.toLowerCase()} purities yet.{" "}
            {!isGold && "Add 925 (sterling) and 999 (fine) below to start selling silver."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {rates.map((r) => (
              <div key={r.metalPurityId} className="rounded-lg border border-gray-100 p-4">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  {metalName} {r.purityName}
                  <span className="ml-1 normal-case text-gray-400">({(r.purityFactor * 100).toFixed(1)}%)</span>
                </p>
                <p className="mt-1 text-lg font-bold text-gray-900">
                  {r.currentRate == null ? <span className="text-amber-600">Not set</span> : `${inr(r.currentRate)}/g`}
                </p>
                <p className="text-xs text-gray-400">Updated {when(r.lastUpdatedAt)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Update */}
      {editable.length > 0 && (
        <div className="rounded-xl border bg-white p-5">
          <h2 className="mb-1 font-semibold text-gray-800">Update rate</h2>
          <p className="mb-4 text-xs text-gray-500">
            {isGold
              ? "Enter today's 24K rate. Every other gold purity is recalculated from it."
              : "Silver purities are set individually."}
          </p>
          <div className="space-y-3">
            {editable.map((r) => (
              <div key={r.metalPurityId} className="flex flex-wrap items-center gap-3">
                <label htmlFor={`rate-${r.metalPurityId}`} className="w-28 text-sm font-medium text-gray-700">
                  {metalName} {r.purityName}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">₹</span>
                  <input
                    id={`rate-${r.metalPurityId}`}
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    placeholder={r.currentRate != null ? String(r.currentRate) : "per gram"}
                    value={inputs[r.metalPurityId] ?? ""}
                    onChange={(e) => setInputs((s) => ({ ...s, [r.metalPurityId]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && save(r)}
                    className="w-40 rounded-lg border border-gray-300 py-1.5 pl-7 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <span className="text-xs text-gray-400">/ gram</span>
                <button
                  onClick={() => save(r)}
                  disabled={saving === r.metalPurityId}
                  className="rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700 disabled:opacity-50"
                >
                  {saving === r.metalPurityId ? "Saving…" : "Save"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {isGold && !base24k && rates.length > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          No 24K purity (factor 1.0) exists, so gold rates can't be derived. Add a 24K purity below.
        </p>
      )}

      {/* Add purity */}
      {metal && (
        <div className="rounded-xl border bg-white p-5">
          <h2 className="mb-1 font-semibold text-gray-800">Add {metalName.toLowerCase()} purity</h2>
          <p className="mb-4 text-xs text-gray-500">
            {isGold ? "e.g. 14K with factor 0.585." : "e.g. 925 (sterling) with factor 0.925, or 999 (fine) with factor 0.999."}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">Purity name</span>
              <input
                value={newPurity.name}
                onChange={(e) => setNewPurity((s) => ({ ...s, name: e.target.value }))}
                placeholder={isGold ? "14K" : "925"}
                className="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">Purity factor (0–1)</span>
              <input
                type="number"
                min={0}
                max={1}
                step="0.001"
                value={newPurity.factor}
                onChange={(e) => setNewPurity((s) => ({ ...s, factor: e.target.value }))}
                placeholder={isGold ? "0.585" : "0.925"}
                className="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>
            <button
              onClick={createPurity}
              disabled={addingPurity}
              className="rounded-lg bg-gray-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-gray-700 disabled:opacity-50"
            >
              {addingPurity ? "Adding…" : "Add purity"}
            </button>
          </div>
        </div>
      )}

      {!metal && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          The metal "{metalName}" doesn't exist yet in the catalogue master data.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Diamonds — Cut × Colour × Clarity matrix
// ═══════════════════════════════════════════════════════════════════════════

const dKey = (cut: string, color: string, clarity: string) => `${cut}|${color}|${clarity}`;

function DiamondSection({ notify }: { notify: (t: Toast) => void }) {
  const [rates, setRates] = useState<DiamondRate[]>([]);
  const [cut, setCut] = useState(DIAMOND_CUTS[0]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRates(await getDiamondRates());
    } catch (e) {
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byKey = useMemo(() => {
    const m = new Map<string, DiamondRate>();
    rates.forEach((r) => m.set(dKey(r.cut, r.color, r.clarity), r));
    return m;
  }, [rates]);

  // Rates saved earlier with grades outside the standard lists stay visible here.
  const otherRates = rates.filter(
    (r) => !DIAMOND_CUTS.includes(r.cut) || !DIAMOND_COLORS.includes(r.color) || !DIAMOND_CLARITIES.includes(r.clarity)
  );

  const pending = Object.entries(edits).filter(([, v]) => v.trim() !== "");
  const setCount = (c: string) => rates.filter((r) => r.cut === c).length;

  const saveAll = async () => {
    const parsed = pending.map(([k, v]) => ({ k, v: Number(v) }));
    const bad = parsed.find((p) => Number.isNaN(p.v) || p.v <= 0);
    if (bad) return notify({ kind: "err", text: "Rates must be numbers above zero." });
    if (!window.confirm(`Save ${parsed.length} diamond rate${parsed.length > 1 ? "s" : ""}? Products with these diamonds will be re-priced.`)) return;

    setSaving(true);
    let ok = 0;
    const failed: string[] = [];
    const failedKeys = new Set<string>();
    for (const { k, v } of parsed) {
      const [c, col, cla] = k.split("|");
      try {
        await upsertDiamondRate(c, col, cla, v);
        ok++;
      } catch (e) {
        failed.push(`${c} ${col} ${cla}: ${errorMessage(e)}`);
        failedKeys.add(k);
      }
    }
    setSaving(false);
    // Keep only the cells that failed, so they can be retried
    setEdits((s) => Object.fromEntries(Object.entries(s).filter(([k]) => failedKeys.has(k))));
    await load();
    notify(
      failed.length
        ? { kind: "err", text: `${ok} saved, ${failed.length} failed. ${failed[0]}` }
        : { kind: "ok", text: `${ok} diamond rate${ok > 1 ? "s" : ""} saved ✓` }
    );
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-gray-100" />;
  if (loadError)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Couldn't load diamond rates: {loadError}{" "}
        <button onClick={load} className="ml-2 underline">Retry</button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-white p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-800">Rate per carat</h2>
          <button
            onClick={saveAll}
            disabled={saving || pending.length === 0}
            className="rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700 disabled:opacity-40"
          >
            {saving ? "Saving…" : pending.length ? `Save ${pending.length} change${pending.length > 1 ? "s" : ""}` : "No changes"}
          </button>
        </div>
        <p className="mb-4 text-xs text-gray-500">
          Diamond value = carat weight × rate for its cut, colour and clarity. A product whose diamond grade has no rate here can't be priced.
        </p>

        {/* Cut selector */}
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Cut">
          {DIAMOND_CUTS.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cut === c}
              onClick={() => setCut(c)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                cut === c ? "border-amber-600 bg-amber-50 text-amber-800" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {c} cut <span className="ml-1 text-gray-400">{setCount(c)}/{DIAMOND_COLORS.length * DIAMOND_CLARITIES.length}</span>
            </button>
          ))}
        </div>

        {/* Colour × Clarity grid */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white px-2 py-2 text-left text-xs font-medium text-gray-500">
                  Colour ↓ / Clarity →
                </th>
                {DIAMOND_CLARITIES.map((cl) => (
                  <th key={cl} className="px-1 py-2 text-center text-xs font-semibold text-gray-600">{cl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DIAMOND_COLORS.map((col) => (
                <tr key={col} className="border-t border-gray-100">
                  <th scope="row" className="sticky left-0 bg-white px-2 py-1 text-left text-xs font-semibold text-gray-700">{col}</th>
                  {DIAMOND_CLARITIES.map((cla) => {
                    const k = dKey(cut, col, cla);
                    const existing = byKey.get(k);
                    const edited = (edits[k] ?? "").trim() !== "";
                    return (
                      <td key={cla} className="p-1">
                        <input
                          aria-label={`${cut} ${col} ${cla} rate per carat`}
                          type="number"
                          min={0}
                          step="1"
                          inputMode="numeric"
                          value={edits[k] ?? ""}
                          placeholder={existing ? existing.ratePerCarat.toLocaleString("en-IN") : "—"}
                          title={existing ? `Current: ${inr(existing.ratePerCarat)}/ct · updated ${when(existing.updatedAt)}` : "No rate yet"}
                          onChange={(e) => setEdits((s) => ({ ...s, [k]: e.target.value }))}
                          className={`w-24 rounded-md border px-2 py-1 text-right text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                            edited
                              ? "border-amber-500 bg-amber-50"
                              : existing
                              ? "border-gray-200 placeholder:text-gray-800"
                              : "border-dashed border-gray-200 placeholder:text-gray-300"
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-gray-400">
          Grey numbers are current rates (₹ per carat). Type to change; changed cells turn amber until saved.
        </p>
      </div>

      {otherRates.length > 0 && (
        <div className="rounded-xl border bg-white p-5">
          <h3 className="mb-2 text-sm font-semibold text-gray-800">Other saved grades</h3>
          <p className="mb-3 text-xs text-gray-500">These rates use grades outside the standard grid above.</p>
          <ul className="space-y-1 text-sm text-gray-700">
            {otherRates.map((r) => (
              <li key={r.id}>
                {r.cut} · {r.color} · {r.clarity} — {inr(r.ratePerCarat)}/ct
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Gemstones — type × quality
// ═══════════════════════════════════════════════════════════════════════════

function GemstoneSection({ notify }: { notify: (t: Toast) => void }) {
  const [rates, setRates] = useState<GemstoneRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ type: "", quality: GEMSTONE_QUALITIES[0], rate: "", unit: GEMSTONE_UNITS[0] });
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRates(await getGemstoneRates());
    } catch (e) {
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (type: string, quality: string, rate: number, unit: string) => {
    if (!type.trim() || !quality.trim()) {
      notify({ kind: "err", text: "Stone type and quality are required." });
      return false;
    }
    if (!(rate > 0)) {
      notify({ kind: "err", text: "Rate must be above zero." });
      return false;
    }
    try {
      await upsertGemstoneRate(type.trim(), quality.trim(), rate, unit);
      notify({ kind: "ok", text: `${type.trim()} (${quality.trim()}) — ${inr(rate)}/${unit.toLowerCase()} saved ✓` });
      await load();
      return true;
    } catch (e) {
      notify({ kind: "err", text: `Save failed: ${errorMessage(e)}` });
      return false;
    }
  };

  const addRate = async () => {
    setSaving(true);
    const ok = await save(form.type, form.quality, Number(form.rate), form.unit);
    if (ok) setForm((f) => ({ ...f, type: "", rate: "" }));
    setSaving(false);
  };

  const sorted = [...rates].sort(
    (a, b) => a.gemstoneType.localeCompare(b.gemstoneType) || a.quality.localeCompare(b.quality)
  );

  return (
    <div className="space-y-4">
      {/* Add / update */}
      <div className="rounded-xl border bg-white p-5">
        <h2 className="mb-1 font-semibold text-gray-800">Add or update a gemstone rate</h2>
        <p className="mb-4 text-xs text-gray-500">
          Gemstone value = weight × rate for its type and quality. Saving an existing type + quality replaces its rate.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-gray-600">Stone type</span>
            <input
              list="gemstone-types"
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              placeholder="Ruby"
              className="w-44 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <datalist id="gemstone-types">
              {GEMSTONE_SUGGESTIONS.map((g) => <option key={g} value={g} />)}
            </datalist>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-gray-600">Quality</span>
            <select
              value={form.quality}
              onChange={(e) => setForm((f) => ({ ...f, quality: e.target.value }))}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {GEMSTONE_QUALITIES.map((q) => <option key={q}>{q}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-gray-600">Rate (₹)</span>
            <input
              type="number"
              min={0}
              step="1"
              value={form.rate}
              onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && addRate()}
              placeholder="2500"
              className="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-gray-600">Per</span>
            <select
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {GEMSTONE_UNITS.map((u) => <option key={u}>{u}</option>)}
            </select>
          </label>
          <button
            onClick={addRate}
            disabled={saving}
            className="rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save rate"}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-white p-5">
        <h2 className="mb-4 font-semibold text-gray-800">Current gemstone rates</h2>
        {loading ? (
          <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
        ) : loadError ? (
          <p className="text-sm text-red-700">
            Couldn't load gemstone rates: {loadError}{" "}
            <button onClick={load} className="ml-2 underline">Retry</button>
          </p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-gray-500">No gemstone rates yet. Products with gemstones can't be priced until their type and quality have a rate.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-left">Stone</th>
                  <th className="px-4 py-2 text-left">Quality</th>
                  <th className="px-4 py-2 text-right">Rate</th>
                  <th className="px-4 py-2 text-left">Updated</th>
                  <th className="px-4 py-2 text-right">Change rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sorted.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2 font-medium text-gray-800">{r.gemstoneType}</td>
                    <td className="px-4 py-2 text-gray-600">{r.quality}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-gray-900">
                      {inr(r.ratePerUnit)}<span className="text-xs text-gray-400">/{r.rateUnit.toLowerCase()}</span>
                    </td>
                    <td className="px-4 py-2 text-xs text-gray-400">{when(r.updatedAt)}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-2">
                        <input
                          aria-label={`New rate for ${r.gemstoneType} ${r.quality}`}
                          type="number"
                          min={0}
                          value={editing[r.id] ?? ""}
                          onChange={(e) => setEditing((s) => ({ ...s, [r.id]: e.target.value }))}
                          placeholder={String(r.ratePerUnit)}
                          className="w-24 rounded-md border border-gray-200 px-2 py-1 text-right text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          disabled={!editing[r.id]}
                          onClick={async () => {
                            if (await save(r.gemstoneType, r.quality, Number(editing[r.id]), r.rateUnit))
                              setEditing((s) => ({ ...s, [r.id]: "" }));
                          }}
                          className="rounded-md bg-gray-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-30"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
