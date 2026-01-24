import { useEffect, useState } from "react";
import api from "../utils/axios";

export default function VerifyEmail() {
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get("uid");
    const token = params.get("token");

    if (!uid || !token) {
      setStatus("error");
      return;
    }

    api
      .get(`/auth/verify-email?uid=${uid}&token=${encodeURIComponent(token)}`)
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      {status === "loading" && <p>Verifying your email…</p>}

      {status === "success" && (
        <div className="text-center">
          <h2 className="text-2xl font-bold text-green-600">
            Email verified successfully
          </h2>
          <p className="mt-2">You can now log in and place orders.</p>
        </div>
      )}

      {status === "error" && (
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600">
            Verification failed
          </h2>
          <p className="mt-2">The link may be invalid or expired.</p>
        </div>
      )}
    </div>
  );
}
