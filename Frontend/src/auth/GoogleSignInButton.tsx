import { useEffect, useRef, useState } from "react";

/** The bits of Google Identity Services (accounts.google.com/gsi/client) this button uses. */
interface GoogleId {
  initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: "popup" }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise: Promise<void> | null = null;

/** Loads Google's sign-in script once, on first use. */
function loadScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null; // allow a retry next time the sheet opens
      reject(new Error("Google sign-in couldn't load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Google's own "Continue with Google" button. Google hands back an ID token (`credential`),
 * which the caller sends to our server to check and sign in.
 */
export default function GoogleSignInButton({
  clientId,
  onCredential,
  onError,
}: {
  clientId: string;
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Latest callbacks without re-rendering Google's button
  const cb = useRef({ onCredential, onError });
  cb.current = { onCredential, onError };

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        const g = window.google?.accounts?.id;
        if (cancelled || !g || !ref.current) return;
        g.initialize({
          client_id: clientId,
          ux_mode: "popup",
          callback: (r) =>
            r.credential ? cb.current.onCredential(r.credential) : cb.current.onError("Google sign-in was cancelled."),
        });
        g.renderButton(ref.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width: Math.min(ref.current.offsetWidth || 360, 400),
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (failed) {
    return <p className="text-center text-xs text-gray-500">Google sign-in isn't available right now.</p>;
  }
  return <div ref={ref} className="flex min-h-[44px] w-full justify-center" />;
}
