import { useEffect, useState } from "react";
import CreateProductModal from "../../components/admin/CreateProductModal";
import MarketRateModal from "../../components/admin/MarketRateModal";

type ExperienceMode = "default" | "festive" | "winter" | "occasion";
const API_BASE = "http://localhost:5002";

export default function AdminSettings() {
  const [liveMode, setLiveMode] = useState<ExperienceMode>("default");
  const [draftMode, setDraftMode] = useState<ExperienceMode>("default");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [openMarketRates, setOpenMarketRates] = useState(false);
  const [openProducts, setOpenProducts] = useState(false);

  /* --------------------------------
     Load LIVE experience
     -------------------------------- */
  useEffect(() => {
    fetch(`${API_BASE}/api/site/experience`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data?.mode) {
          setLiveMode(data.mode);
          setDraftMode(data.mode);
        }
      })
      .catch(() => {
        setMessage("⚠️ Failed to load site experience");
      });
  }, []);

  /* --------------------------------
     Preview (local only)
     -------------------------------- */
  function previewModeChange(mode: ExperienceMode) {
    setDraftMode(mode);
    document.documentElement.setAttribute("data-experience", mode);
    setMessage("Previewing changes (not published)");
  }

  /* --------------------------------
     Publish to backend
     -------------------------------- */
  async function saveExperience() {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`${API_BASE}/api/admin/site/experience`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ mode: draftMode }),
      });

      if (!res.ok) throw new Error();

      setLiveMode(draftMode);
      setMessage("✅ Experience updated successfully");
    } catch {
      setMessage("❌ Failed to update experience");
    } finally {
      setSaving(false);
    }
  }

  const hasChanges = draftMode !== liveMode;

  return (
    <>
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        <h1 className="text-3xl font-bold text-gray-800">Admin Settings</h1>

        <p className="text-gray-600 max-w-2xl">
          Manage site configuration, products, pricing and seasonal experience
          from one place.
        </p>

        {/* ===================== SITE EXPERIENCE ===================== */}
        <div className="bg-white rounded-xl p-6 border space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">
            Site Experience
          </h2>

          <p className="text-sm text-gray-600">
            Control festive, winter or occasion-based themes.
          </p>

          <select
            value={draftMode}
            onChange={(e) =>
              previewModeChange(e.target.value as ExperienceMode)
            }
            className="border rounded px-4 py-2 w-full max-w-xs"
          >
            <option value="default">Default (Everyday)</option>
            <option value="festive">Festive (Puja / Diwali)</option>
            <option value="winter">Winter (Cool Premium)</option>
            <option value="occasion">Occasion (Weddings)</option>
          </select>

          <div className="text-sm text-gray-500">
            Live mode: <strong>{liveMode}</strong>
            {hasChanges && (
              <span className="ml-2 text-yellow-600">• Unsaved changes</span>
            )}
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={saveExperience}
              disabled={!hasChanges || saving}
              className="
                bg-[color:var(--accent)]
                text-white px-6 py-2 rounded-full
                hover:shadow-[0_0_18px_var(--accent-soft)]
                disabled:opacity-50
                transition
              "
            >
              {saving ? "Saving..." : "Save Experience"}
            </button>

            {message && (
              <span className="text-sm text-gray-600">{message}</span>
            )}
          </div>
        </div>

        {/* ===================== OTHER SETTINGS ===================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div
            onClick={() => setOpenMarketRates(true)}
            className="bg-white rounded-xl p-6 border cursor-pointer hover:shadow-md transition"
          >
            <h2 className="text-lg font-semibold mb-2">Market Rates</h2>
            <p className="text-sm text-gray-600">
              Update gold, silver and diamond rates.
            </p>
          </div>

          <div
            onClick={() => setOpenProducts(true)}
            className="bg-white rounded-xl p-6 border cursor-pointer hover:shadow-md transition"
          >
            <h2 className="text-lg font-semibold mb-2">Products</h2>
            <p className="text-sm text-gray-600">
              Add, edit and manage jewellery listings.
            </p>
          </div>
        </div>
      </div>

      {/* ===================== MODALS ===================== */}
      <MarketRateModal
        open={openMarketRates}
        onClose={() => setOpenMarketRates(false)}
      />

      <CreateProductModal
        open={openProducts}
        onClose={() => setOpenProducts(false)}
      />
    </>
  );
}
