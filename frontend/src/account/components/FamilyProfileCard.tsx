type Profile = {
  name: string;
  relationship: string;
  ringSize?: string;
  bangleSize?: string;
};

const FamilyProfileCard = ({ profile }: { profile: Profile }) => {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {profile.name}
            <span className="ml-2 text-xs text-gray-500">
              ({profile.relationship})
            </span>
          </p>

          <div className="mt-2 text-sm text-gray-600">
            {profile.ringSize && <p>Ring Size: {profile.ringSize}</p>}
            {profile.bangleSize && <p>Bangle Size: {profile.bangleSize}</p>}
          </div>
        </div>

        <button className="text-sm text-gray-600 hover:text-gray-900">
          Edit
        </button>
      </div>
    </div>
  );
};

export default FamilyProfileCard;
