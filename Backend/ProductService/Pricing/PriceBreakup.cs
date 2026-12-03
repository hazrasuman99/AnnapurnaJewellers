namespace ProductService.Pricing;

/// <summary>
/// Full price breakdown for a jewellery variant.
/// All fields are immutable after calculation.
///
/// GST split (CRITICAL — per PRD MOD-13):
///   GstMetal  = GstMetalPercentage% × (MetalCost + WastageCost)
///   GstMaking = GstMakingPercentage% × MakingCharge
///   TotalGst  = GstMetal + GstMaking
/// </summary>
public class PriceBreakup
{
    // ── Component costs (pre-GST) ────────────────────────────────────────
    public decimal MetalCost    { get; init; }  // Metal rate × net weight
    public decimal WastageCost  { get; init; }  // Wastage% × MetalCost
    public decimal MakingCharge { get; init; }  // Making ₹/g × weight
    public decimal DiamondCost  { get; init; }  // Sum of all diamond components
    public decimal GemstoneCost { get; init; }  // Sum of all gemstone components

    // ── GST (split per PRD [CRITICAL]) ───────────────────────────────────
    public decimal GstMetal   { get; init; }   // 3% on (Metal + Wastage)
    public decimal GstMaking  { get; init; }   // 5% on Making Charges
    public decimal TotalGst   { get; init; }   // GstMetal + GstMaking

    // ── Totals ───────────────────────────────────────────────────────────
    public decimal SubTotal    { get; init; }   // All components before GST
    public decimal FinalPrice  { get; init; }   // SubTotal + TotalGst, rounded to 2dp

    // ── GST rates used (for display) ─────────────────────────────────────
    public decimal GstMetalRate   { get; init; }  // e.g. 3
    public decimal GstMakingRate  { get; init; }  // e.g. 5

    // ── Component list (for breakdown display on product page) ───────────
    public IReadOnlyList<PriceComponent> Components { get; init; } = [];
}
