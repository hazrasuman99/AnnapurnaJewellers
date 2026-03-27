type ProductActionsProps = {
  primaryCtaLabel?: string;
  onPrimaryAction?: () => void;
  onVisitStore?: () => void;
  onTalkToExpert?: () => void;
};

export default function ProductActions({
  primaryCtaLabel = "Proceed",
  onPrimaryAction,
  onVisitStore,
  onTalkToExpert,
}: ProductActionsProps) {
  const handlePrimaryClick = () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
    onPrimaryAction?.();
  };

  return (
    <section className="mt-20">
      <div className="max-w-3xl px-4 mx-auto">
        <div className="border-t border-[color:var(--border-soft)] pt-8 space-y-6">
          <p className="text-sm text-[color:var(--text-secondary)]">
            Prefer to see it in person or discuss details before deciding?
          </p>

          <div className="space-y-1">
            <button
              type="button"
              onClick={handlePrimaryClick}
              className="
                w-full rounded-lg bg-gray-900 py-3
                text-sm font-medium text-white
                hover:bg-gray-800 transition
              "
            >
              {primaryCtaLabel}
            </button>

            <p className="text-xs text-center text-gray-500">
              We’ll confirm details before processing
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={onVisitStore}
              className="
                flex-1 border border-[color:var(--border-soft)]
                rounded-lg py-3 text-sm font-medium
                text-[color:var(--text-primary)]
                hover:border-[color:var(--accent)] transition
              "
            >
              Visit Store
            </button>

            <button
              type="button"
              onClick={onTalkToExpert}
              className="
                flex-1 border border-[color:var(--border-soft)]
                rounded-lg py-3 text-sm font-medium
                text-[color:var(--text-primary)]
                hover:border-[color:var(--accent)] transition
              "
            >
              Talk to Jewellery Expert
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
