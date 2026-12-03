namespace OrderService.Models;

/// <summary>
/// PRD MOD-10 FR-10-02: Immutable price snapshot stored with each order item.
///
/// Stored as JSONB on OrderItem.PriceSnapshotJson.
/// MUST NEVER be modified after creation.
/// </summary>
public class PriceSnapshot
{
    // ── Metal ────────────────────────────────────────────────────────────────
    public string MetalType { get; set; } = "";           // e.g. "Gold"
    public string MetalPurity { get; set; } = "";         // e.g. "22K"
    public decimal MetalNetWeightGrams { get; set; }
    public decimal MetalGrossWeightGrams { get; set; }
    public decimal MetalRatePerGram { get; set; }         // ₹/gram at order time
    public decimal MetalValue { get; set; }               // net weight × rate

    // ── Wastage ───────────────────────────────────────────────────────────────
    public decimal WastagePercentage { get; set; }
    public decimal WastageValue { get; set; }

    // ── Making ────────────────────────────────────────────────────────────────
    public string MakingChargeMethod { get; set; } = "PerGram";  // PerGram | Fixed | Percentage
    public decimal MakingChargeRate { get; set; }
    public decimal MakingChargeValue { get; set; }

    // ── Diamonds ─────────────────────────────────────────────────────────────
    public List<DiamondSnapshot> Diamonds { get; set; } = [];

    // ── Gemstones ────────────────────────────────────────────────────────────
    public List<GemstoneSnapshot> Gemstones { get; set; } = [];

    // ── Totals ────────────────────────────────────────────────────────────────
    public decimal SubTotal { get; set; }                 // before GST

    // ── GST (PRD: 3% metal+wastage, 5% making) ───────────────────────────────
    public decimal GstMetalRate { get; set; } = 3m;
    public decimal GstMetalAmount { get; set; }
    public decimal GstMakingRate { get; set; } = 5m;
    public decimal GstMakingAmount { get; set; }
    public decimal TotalGst { get; set; }

    // ── Discount ─────────────────────────────────────────────────────────────
    public decimal DiscountAmount { get; set; }

    // ── Final ────────────────────────────────────────────────────────────────
    public decimal TotalPaid { get; set; }

    // ── Codes (PRD FR-10-27) ─────────────────────────────────────────────────
    public string HsnCode { get; set; } = "7113";         // HS 7113 for jewellery
    public string SacCode { get; set; } = "9988";
    public string? BisHallmarkRef { get; set; }

    // ── Metadata ─────────────────────────────────────────────────────────────
    public DateTime SnapshotAt { get; set; }
}

public class DiamondSnapshot
{
    public decimal CaratWeight { get; set; }
    public string Cut { get; set; } = "";
    public string Color { get; set; } = "";
    public string Clarity { get; set; } = "";
    public decimal RatePerCarat { get; set; }
    public decimal Value { get; set; }
}

public class GemstoneSnapshot
{
    public string Type { get; set; } = "";
    public string Quality { get; set; } = "";
    public decimal WeightRatti { get; set; }
    public decimal WeightCarat { get; set; }
    public decimal RatePerUnit { get; set; }
    public decimal Value { get; set; }
}
