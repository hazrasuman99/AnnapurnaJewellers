import { useEffect, useState } from "react";
import FamilyProfileCard from "../components/FamilyProfileCard";
import FamilyProfileForm from "../components/FamilyProfileForm";
import { getFamilyProfiles } from "../services/accountApi";
import { FamilyProfile } from "../types/familyProfile";

const FamilyProfiles = () => {
  const [profiles, setProfiles] = useState<FamilyProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getFamilyProfiles();
        setProfiles(data);
      } catch (e) {
        console.error("Failed to load profiles", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return <p className="text-sm text-gray-600">Loading profiles...</p>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Family Profiles</h1>

        <button
          onClick={() => setShowForm(true)}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm text-white"
        >
          Add Profile
        </button>
      </div>

      {profiles.length === 0 ? (
        <p className="text-sm text-gray-600">No family profiles added yet.</p>
      ) : (
        <div className="space-y-4">
          {profiles.map((profile) => (
            <FamilyProfileCard key={profile.id} profile={profile} />
          ))}
        </div>
      )}

      {showForm && <FamilyProfileForm onClose={() => setShowForm(false)} />}
    </div>
  );
};

export default FamilyProfiles;
