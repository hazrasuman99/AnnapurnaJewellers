import { useModalDismiss } from "../hooks/useModalDismiss";
import { CallUsSection } from "./CallUs";
import CloseButton from "./ui/CloseButton";
import { STORE } from "../config";

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ContactModal({ open, onClose }: ContactModalProps) {
  const onBackdropClick = useModalDismiss(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onBackdropClick}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white w-full max-w-lg rounded-xl shadow-xl relative p-6">
        {/* Close */}
        <CloseButton onClick={onClose} />

        {/* Title */}
        <h2 className="text-2xl font-semibold text-yellow-700 mb-2">
          We’re here to help 💛
        </h2>

        {/* Sub text */}
        <p className="text-gray-600 mb-6">
          Whether you’re exploring our jewellery or need help with an order,
          we’re always happy to hear from you.
        </p>

        {/* Call */}
        <div className="mb-5">
          <CallUsSection />
        </div>

        {/* Email */}
        <div className="mb-6">
          <h3 className="font-medium mb-1">Want to write to us?</h3>
          <p className="text-gray-700">
            ✉️{" "}
            <a href={`mailto:${STORE.email}`} className="font-semibold">
              {STORE.email}
            </a>
          </p>
          <p className="text-sm text-gray-500">
            We usually respond within 24 hours.
          </p>
        </div>
      </div>
    </div>
  );
}
