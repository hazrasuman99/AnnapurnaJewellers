import { useEffect, useState } from "react";
import { useModalDismiss } from "../hooks/useModalDismiss";
import CallUsModal from "./CallUs";
import CloseButton from "./ui/CloseButton";
import { STORE } from "../config";

interface StoreLocationModalProps {
  open: boolean;
  onClose: () => void;
}

export default function StoreLocationModal({
  open,
  onClose,
}: StoreLocationModalProps) {
  const [showCall, setShowCall] = useState(false);
  // While the call popup is on top, Escape/backdrop should close only that one
  const onBackdropClick = useModalDismiss(open && !showCall, onClose);

  // Reset the call popup whenever the store popup closes
  useEffect(() => {
    if (!open) setShowCall(false);
  }, [open]);

  if (!open) return null;


  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onBackdropClick}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white w-full max-w-lg rounded-xl shadow-xl relative overflow-hidden">
        {/* Close */}
        <CloseButton onClick={onClose} />

        {/* 🗺️ Google Map Embed (NO API KEY REQUIRED) */}
        <iframe
          title="Annapurna Jewellers location map"
          src={STORE.mapEmbedSrc}
          className="w-full h-56 border-0"
          loading="lazy"
        ></iframe>
        {/* Content */}
        <div className="p-6">
          <h2 className="text-2xl font-semibold text-yellow-700 mb-1">
            Visit Our Store 🏬
          </h2>

          <p className="text-gray-600 mb-4">
            We’d love to welcome you in person. Visit our store to explore our
            jewellery collections up close.
          </p>

          <div className="border rounded-lg p-4 mb-5">
            <p className="font-semibold text-gray-800">Annapurna Jewellers</p>
            <p className="text-sm text-gray-600">Howrah, West Bengal</p>

            <div className="mt-3 text-sm text-gray-700 space-y-1">
              <p>🕒 Mon – Sat: 10:00 AM – 7:00 PM</p>
              <button
                type="button"
                onClick={() => setShowCall(true)}
                className="text-left text-[color:var(--accent)] hover:underline"
              >
                📞 Call store for assistance
              </button>
            </div>
          </div>

          <a
            href={STORE.mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-yellow-600 text-white text-center px-4 py-2 rounded hover:bg-yellow-700"
          >
            Get Directions
          </a>
        </div>
      </div>
    </div>
    <CallUsModal open={showCall} onClose={() => setShowCall(false)} />
    </>
  );
}
