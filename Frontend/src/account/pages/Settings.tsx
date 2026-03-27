const Settings = () => {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your account and security preferences.
        </p>
      </div>

      {/* Account Info */}
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">
          Account Information
        </h2>

        <div className="space-y-2 text-sm text-gray-700">
          <p>
            <span className="font-medium">Email:</span> user@email.com
          </p>
          <p>
            <span className="font-medium">Phone:</span> +91 XXXXXXXXXX
          </p>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          To update email or phone number, please contact support.
        </p>
      </section>

      {/* Change Password */}
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Security</h2>

        <button className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
          Change Password
        </button>
      </section>

      {/* Logout */}
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Session</h2>

        <button className="rounded-md bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100">
          Logout
        </button>
      </section>
    </div>
  );
};

export default Settings;
