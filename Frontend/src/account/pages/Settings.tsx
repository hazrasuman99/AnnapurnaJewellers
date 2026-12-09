import { useEffect, useState } from "react";
import api from "../../utils/axios";
import { useAuth } from "../../contexts/AuthContext";

interface Me {
  email: string | null;
  phone: string | null;
  isEmailVerified: boolean;
  isMobileVerified: boolean;
}

/** "9830011111" → "+91 98300 11111" (other formats are shown as stored). */
const formatPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
  return ten.length === 10 ? `+91 ${ten.slice(0, 5)} ${ten.slice(5)}` : p;
};

const Settings = () => {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [resetState, setResetState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const { logout } = useAuth();

  // No in-app password change on the server yet: email the account a reset link instead
  const sendReset = async () => {
    if (!me?.email) return;
    setResetState("sending");
    try {
      await api.post("/auth/forgot-password", { email: me.email });
      setResetState("sent");
    } catch {
      setResetState("error");
    }
  };

  useEffect(() => {
    api.get<Me>("/auth/me").then((r) => setMe(r.data)).catch(() => setFailed(true));
  }, []);

  const value = (v: string | null | undefined, verified: boolean, fmt: (x: string) => string = (x) => x) =>
    !me ? (failed ? "Couldn't load" : "Loading…") : v ? (
      <>
        {fmt(v)}{" "}
        {verified && <span className="ml-1 rounded bg-green-50 px-1.5 py-0.5 text-[11px] font-medium text-green-700">Verified</span>}
      </>
    ) : (
      <span className="text-gray-400">Not added</span>
    );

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
            <span className="font-medium">Email:</span> {value(me?.email, !!me?.isEmailVerified)}
          </p>
          <p>
            <span className="font-medium">Phone:</span> {value(me?.phone, !!me?.isMobileVerified, formatPhone)}
          </p>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          To update email or phone number, please contact support.
        </p>
      </section>

      {/* Change Password */}
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Security</h2>

        <button
          type="button"
          onClick={sendReset}
          disabled={!me?.email || resetState === "sending" || resetState === "sent"}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          {resetState === "sending" ? "Sending…" : "Change Password"}
        </button>
        <p className="mt-2 text-xs text-gray-500">
          {resetState === "sent"
            ? `We've emailed a link to ${me?.email}. It works for 15 minutes.`
            : resetState === "error"
              ? "Couldn't send the link. Please try again."
              : me && !me.email
                ? "Add an email address to your account to change your password."
                : "We'll email you a secure link to set a new password."}
        </p>
      </section>

      {/* Logout */}
      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Session</h2>

        <button
          type="button"
          onClick={logout}
          className="rounded-md bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          Logout
        </button>
      </section>
    </div>
  );
};

export default Settings;
