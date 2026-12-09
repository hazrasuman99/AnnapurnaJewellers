import { useEffect, useState } from "react";
import {
  getAdminCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  type AdminCoupon,
  type CreateCouponPayload,
} from "../services/adminCouponApi";
import CloseButton from "../../components/ui/CloseButton";

const EMPTY_FORM: CreateCouponPayload = {
  code: "",
  discountType: "Percent",
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscountAmount: undefined,
  applicableToAll: true,
  usageLimit: undefined,
  expiresAt: undefined,
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminCoupon | null>(null);
  const [form, setForm] = useState<CreateCouponPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    getAdminCoupons().then(setCoupons).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (c: AdminCoupon) => {
    setEditTarget(c);
    setForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderAmount: c.minOrderAmount,
      maxDiscountAmount: c.maxDiscountAmount ?? undefined,
      applicableToAll: c.applicableToAll,
      usageLimit: c.usageLimit ?? undefined,
      expiresAt: c.expiresAt ?? undefined,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTarget) {
        const updated = await updateCoupon(editTarget.id, form);
        setCoupons((prev) => prev.map((c) => c.id === editTarget.id ? updated : c));
        showToast("Coupon updated ✓");
      } else {
        const created = await createCoupon(form);
        setCoupons((prev) => [created, ...prev]);
        showToast("Coupon created ✓");
      }
      setShowForm(false);
    } catch {
      showToast("Failed to save coupon");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: AdminCoupon) => {
    const updated = await updateCoupon(c.id, { isActive: !c.isActive });
    setCoupons((prev) => prev.map((x) => x.id === c.id ? updated : x));
  };

  const handleDelete = async (c: AdminCoupon) => {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    await deleteCoupon(c.id);
    setCoupons((prev) => prev.filter((x) => x.id !== c.id));
    showToast("Coupon deleted");
  };

  return (
    <div className="p-6 space-y-5">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Coupons & Promotions</h1>
          <p className="text-sm text-gray-500">{coupons.length} coupons</p>
        </div>
        <button onClick={openCreate}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition">
          + New Coupon
        </button>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {editTarget ? "Edit Coupon" : "Create Coupon"}
              </h2>
              <CloseButton placement="inline" onClick={() => setShowForm(false)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Code *</label>
                <input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="SAVE10"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Discount Type</label>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value as "Percent" | "Fixed" }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Percent">Percent (%)</option>
                  <option value="Fixed">Fixed (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Discount Value {form.discountType === "Percent" ? "(%)" : "(₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.discountValue}
                  onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.minOrderAmount}
                  onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Max Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.maxDiscountAmount ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, maxDiscountAmount: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="Unlimited"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  value={form.usageLimit ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="Unlimited"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Expires At</label>
                <input
                  type="datetime-local"
                  value={form.expiresAt ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value || undefined }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="applicableToAll"
                  checked={form.applicableToAll}
                  onChange={(e) => setForm((f) => ({ ...f, applicableToAll: e.target.checked }))}
                  className="rounded"
                />
                <label htmlFor="applicableToAll" className="text-sm text-gray-700">
                  Applicable to all products
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={handleSave} disabled={!form.code || saving}
                className="flex-1 rounded-lg bg-amber-600 py-2.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition">
                {saving ? "Saving…" : editTarget ? "Update Coupon" : "Create Coupon"}
              </button>
              <button onClick={() => setShowForm(false)}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
        ) : coupons.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-4xl mb-3">🏷️</p>
            <p className="font-medium">No coupons yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Code</th>
                <th className="px-4 py-3 text-left">Discount</th>
                <th className="px-4 py-3 text-right">Min Order</th>
                <th className="px-4 py-3 text-center">Usage</th>
                <th className="px-4 py-3 text-left">Expires</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-semibold text-gray-900">{c.code}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {c.discountType === "Percent" ? `${c.discountValue}%` : `₹${c.discountValue}`}
                    {c.maxDiscountAmount && (
                      <span className="text-xs text-gray-400 ml-1">(max ₹{c.maxDiscountAmount})</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    ₹{c.minOrderAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {c.expiresAt
                      ? new Date(c.expiresAt).toLocaleDateString("en-IN")
                      : "Never"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(c)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                        c.isActive ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(c)}
                        className="text-amber-600 hover:text-amber-800 text-xs font-medium">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(c)}
                        className="text-red-500 hover:text-red-700 text-xs font-medium">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
