import { useEffect, useRef, useState } from "react";
import { useCart } from "../cart/contexts/CartContext";
import { Button, CloseButton } from "../components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const VISITS = "aj_visits";
const DISMISSED = "aj_install_dismissed_at";
const SNOOZE_MS = 14 * 24 * 3600 * 1000;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * "Add to home screen" banner (phones). Shown after the 2nd visit or the first add-to-bag,
 * never on the first page load, and hidden for 14 days once dismissed.
 * Android/Chrome uses the native prompt; iPhone gets Share → Add to Home Screen instructions.
 */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [eligible, setEligible] = useState(false);
  const [hidden, setHidden] = useState(() => Date.now() - Number(localStorage.getItem(DISMISSED) ?? 0) < SNOOZE_MS);
  const { totalItems } = useCart();
  const firstCount = useRef<number | null>(null);

  useEffect(() => {
    // One visit = one browser session
    let visits = Number(localStorage.getItem(VISITS) ?? 0);
    if (!sessionStorage.getItem("aj_counted")) {
      visits += 1;
      localStorage.setItem(VISITS, String(visits));
      sessionStorage.setItem("aj_counted", "1");
    }
    if (visits >= 2) setEligible(true);

    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent); };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  // First add-to-bag in this session also qualifies
  useEffect(() => {
    if (firstCount.current === null) { firstCount.current = totalItems; return; }
    if (totalItems > firstCount.current) setEligible(true);
  }, [totalItems]);

  const canShow = eligible && !hidden && !isStandalone() && (deferred || isIos());
  if (!canShow) return null;

  const dismiss = () => { localStorage.setItem(DISMISSED, String(Date.now())); setHidden(true); };
  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setHidden(true); else dismiss();
    setDeferred(null);
  };

  return (
    <div
      role="dialog"
      aria-label="Install the app"
      className="md:hidden fixed inset-x-3 z-toast bottom-[calc(var(--bottombar-h)+var(--safe-bottom)+12px)] rounded-card bg-surface border border-line shadow-raised p-3 flex items-center gap-3"
    >
      <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-control" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">Get the Annapurna app</p>
        <p className="text-xs text-ink-muted">
          {deferred ? "Live gold rates and your orders, one tap away." : "Tap Share, then “Add to Home Screen”."}
        </p>
      </div>
      {deferred && <Button size="sm" onClick={install}>Install</Button>}
      <CloseButton placement="inline" onClick={dismiss} />
    </div>
  );
}
