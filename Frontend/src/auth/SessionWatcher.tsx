import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { mergeGuestWishlist } from "../services/wishlistApi";

/** Pages that only make sense for a signed-in shopper (the wishlist is not one: guests keep theirs on the device). */
const PRIVATE = /^\/(cart|checkout|account|admin)(\/|$)/;

/**
 * Reacts to sign-in state, wherever it changes (menu, account page, expired login, another tab):
 * - signing out on a private page goes to Home;
 * - a guest opening a private page goes to Home with the sign-in sheet open;
 * - while signed in, any wishlist saved on this device as a guest is copied into the account.
 */
export default function SessionWatcher() {
  const { isAuthenticated, isLoading } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const was = useRef(isAuthenticated);
  const justSignedOut = useRef(false);

  useEffect(() => {
    const before = was.current;
    was.current = isAuthenticated;

    if (before && !isAuthenticated && PRIVATE.test(pathname)) {
      justSignedOut.current = true; // they chose to leave: no sign-in prompt
      navigate("/", { replace: true });
      return;
    }
    // Signed in (including right after the sign-in page reload): move any on-device wishlist into the account.
    // Does nothing when the device list is empty.
    if (isAuthenticated) void mergeGuestWishlist();
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Direct visit (typed URL, old bookmark) while signed out. /admin has its own guard.
  useEffect(() => {
    if (isLoading || isAuthenticated) return;
    if (justSignedOut.current) { justSignedOut.current = false; return; }
    if (PRIVATE.test(pathname) && !pathname.startsWith("/admin")) {
      navigate("/", { replace: true });
      window.dispatchEvent(new Event("aj:login-required"));
    }
  }, [pathname, isAuthenticated, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed out in another tab → follow along here
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token" && !e.newValue) window.location.replace(PRIVATE.test(window.location.pathname) ? "/" : window.location.href);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
