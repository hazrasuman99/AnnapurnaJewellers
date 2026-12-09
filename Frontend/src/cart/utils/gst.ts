import type { CartItem } from "../types/cart";

/**
 * PRD MOD-13 FR-13-05 [CRITICAL]: GST is never a flat 3%.
 *   3% on (metal + wastage), 5% on making charges.
 * Item prices are GST-inclusive; the split comes from the price engine breakdown
 * stored on each cart item. Items without a stored split (older carts) are
 * treated as metal-rated so totals still reconcile.
 */
export type CartGstSummary = {
  subtotalInclGst: number;
  basePrice: number;
  gstMetal: number;
  gstMaking: number;
  totalGst: number;
};

export function summariseCartGst(items: CartItem[]): CartGstSummary {
  let subtotalInclGst = 0;
  let gstMetal = 0;
  let gstMaking = 0;

  for (const item of items) {
    const line = item.price * item.quantity;
    subtotalInclGst += line;
    if (item.gst) {
      gstMetal += item.gst.metal * item.quantity;
      gstMaking += item.gst.making * item.quantity;
    } else {
      gstMetal += line - line / 1.03;
    }
  }

  gstMetal = Math.round(gstMetal);
  gstMaking = Math.round(gstMaking);
  const totalGst = gstMetal + gstMaking;

  return {
    subtotalInclGst,
    basePrice: subtotalInclGst - totalGst,
    gstMetal,
    gstMaking,
    totalGst,
  };
}
