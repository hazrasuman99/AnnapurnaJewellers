using System.Text.Json;

namespace OrderService.Models;

/// <summary>
/// PRD MOD-13 FR-13-05 [CRITICAL]: GST is split, never a flat 3%.
///   3% on (Metal Value + Wastage)  →  CGST 1.5% + SGST 1.5%
///   5% on Making Charges           →  CGST 2.5% + SGST 2.5%
/// Reads the per-item immutable price snapshots so documents show the real split.
/// </summary>
public sealed record OrderGstBreakdown(decimal GstMetal, decimal GstMaking)
{
    public decimal Total => GstMetal + GstMaking;

    public static OrderGstBreakdown From(Order order)
    {
        decimal metal = 0m, making = 0m;

        foreach (var item in order.Items)
        {
            PriceSnapshot? snap = null;
            try { snap = JsonSerializer.Deserialize<PriceSnapshot>(item.PriceSnapshotJson ?? "{}"); }
            catch (JsonException) { /* legacy/corrupt snapshot — handled below */ }

            if (snap is not null)
            {
                // Snapshot GST amounts are already line totals (× quantity) — see checkout.
                metal  += snap.GstMetalAmount;
                making += snap.GstMakingAmount;
            }
        }

        // Legacy orders without split data: attribute the stored tax to metal so totals still reconcile.
        var stored = order.TaxAmount;
        if (metal + making == 0m && stored > 0m)
            return new OrderGstBreakdown(stored, 0m);

        // Keep the document consistent with the charged amount (absorb rounding into metal GST).
        var diff = stored - (metal + making);
        if (stored > 0m && Math.Abs(diff) <= 1m)
            metal += diff;

        return new OrderGstBreakdown(Math.Round(metal, 2), Math.Round(making, 2));
    }
}
