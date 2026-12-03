namespace ProductService.Pricing;

/// <summary>
/// All inputs the pricing engine needs to compute a jewellery price.
/// Instantiated by PriceCalculator from live DB data.
/// </summary>
public class PriceInput
{
    // ── Metal ────────────────────────────────────────────────────────────
    public decimal MetalWeightInGrams { get; init; }
    public decimal MetalRatePerGram   { get; init; }

    // ── Making charges ───────────────────────────────────────────────────
    /// <summary>Flat ₹/gram making charge. The PriceCalculator multiplies by weight.</summary>
    public decimal MakingChargePerGram { get; init; }

    // ── Wastage / Touch ──────────────────────────────────────────────────
    /// <summary>Wastage as a percentage of Metal Value. e.g. 3 = 3%.</summary>
    public decimal WastagePercentage { get; init; }  // e.g. 5 = 5%

    // ── Diamonds (can be empty) ──────────────────────────────────────────
    public IReadOnlyList<DiamondInput> Diamonds { get; init; } = [];

    // ── Gemstones (can be empty) ─────────────────────────────────────────
    public IReadOnlyList<GemstoneInput> Gemstones { get; init; } = [];

    // ── GST [CRITICAL — split rates per PRD MOD-13] ──────────────────────
    /// <summary>GST % on (Metal Value + Wastage). Default 3%.</summary>
    public decimal GstMetalPercentage { get; init; } = 3m;

    /// <summary>GST % on Making Charges. Default 5%.</summary>
    public decimal GstMakingPercentage { get; init; } = 5m;
}

public record DiamondInput(
    decimal Carat,
    decimal RatePerCarat
);

public record GemstoneInput(
    decimal WeightInRatti,   // always stored internally in Ratti (1 Ratti = 0.1215g = 0.6075ct)
    decimal RatePerRatti
);
