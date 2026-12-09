import { useEffect, useState } from "react";

import { EXPERIENCE_MODES, experienceLabel, type ExperienceMode } from "../../design/themes";
import { getSiteExperience, setSiteExperience } from "../../api/site";

/** Site-wide theme switcher (festive / winter / occasion). Lives on the admin Dashboard. */
export default function SiteExperienceCard() {
  const [liveMode, setLiveMode] = useState<ExperienceMode>("default");
  const [draftMode, setDraftMode] = useState<ExperienceMode>("default");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  /* --------------------------------
     Load LIVE experience
     -------------------------------- */
  useEffect(() => {
    getSiteExperience().then((m) => {
      setLiveMode(m);
      setDraftMode(m);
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
      await setSiteExperience(draftMode);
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
            {EXPERIENCE_MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <div className="text-sm text-gray-500">
            Live mode: <strong>{experienceLabel(liveMode)}</strong>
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
  );
}
