import { Button, PriceTag, StickyActionBar } from "../../components/ui";

type Props = {
  total: number;
  loading: boolean;
  onPay: () => void;
  /** e.g. no delivery address chosen yet */
  disabled?: boolean;
  disabledHint?: string;
  cod?: boolean;
};

/** Phone-only pay bar; follows the same rules as the desktop Pay button. */
const MobilePayBar = ({ total, loading, onPay, disabled, disabledHint, cod }: Props) => (
  <StickyActionBar>
    <div className="min-w-0">
      <p className="text-xs text-ink-muted truncate">{disabled && disabledHint ? disabledHint : "Payable amount"}</p>
      <PriceTag amount={total} inclGst />
    </div>
    <Button className="ml-auto" loading={loading} disabled={disabled} onClick={onPay}>
      {cod ? "Place Order" : "Pay Now"}
    </Button>
  </StickyActionBar>
);

export default MobilePayBar;
