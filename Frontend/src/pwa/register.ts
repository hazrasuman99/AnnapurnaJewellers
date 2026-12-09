/** Registers the service worker in production builds only (dev uses Vite's live modules). */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => { /* site still works without it */ });
  });
}
