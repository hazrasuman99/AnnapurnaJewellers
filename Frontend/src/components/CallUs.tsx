import { useModalDismiss } from "../hooks/useModalDismiss";
import CloseButton from "./ui/CloseButton";
import { STORE } from "../config";


/** "Prefer to talk to us?" block — shown in the Contact popup and the Call popup. */
export function CallUsSection() {
  return (
    <div>
      <h3 className="font-medium mb-1">Prefer to talk to us?</h3>
      <p className="text-gray-700">
        📞 <span className="font-semibold"><a href={`tel:${STORE.phoneTel}`}>{STORE.phoneDisplay}</a></span>
      </p>
      <p className="text-sm text-gray-500">{STORE.hoursSummary}</p>
    </div>
  );
}

interface CallUsModalProps {
  open: boolean;
  onClose: () => void;
}

/** Small popup showing only the call section. Sits above other popups. */
export default function CallUsModal({ open, onClose }: CallUsModalProps) {
  const onBackdropClick = useModalDismiss(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40"
      onClick={onBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Call the store"
    >
      <div className="bg-white w-full max-w-sm rounded-xl shadow-xl relative p-6">
        <CloseButton onClick={onClose} />
        <CallUsSection />
      </div>
    </div>
  );
}
