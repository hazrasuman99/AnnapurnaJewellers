namespace OrderService.Models;

public class OrderItem
{
    public Guid Id { get; set; }

    public Guid OrderId { get; set; }

    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = null!;

    // SNAPSHOT VALUES (strings, not enums)
    public string JewelleryType { get; set; } = null!;
    public string MetalType { get; set; } = null!;
    public string? StoneType { get; set; }

    // 🔖 GST CODES (NEW)
    public string HsnCode { get; set; } = null!;     // e.g. 7113
    public string SacCode { get; set; } = null!;     // e.g. 9988

    // Quantity (CRITICAL)
    public int Quantity { get; set; }

    // Pricing snapshot
    public decimal MetalWeight { get; set; }
    public decimal MetalRate { get; set; }

    public decimal StoneWeight { get; set; }
    public decimal StoneRate { get; set; }

    public decimal MakingCharge { get; set; }
    // 💎 DIAMOND SNAPSHOT (NEW)
    public decimal? DiamondCarat { get; set; }
    public decimal? DiamondRatePerCarat { get; set; }
    public string? DiamondQuality { get; set; }
    // Example: "Excellent / G / VVS1"
    // Final price for THIS LINE (qty included)
    public decimal ItemTotal { get; set; }

    // ── Immutable Price Snapshot (MOD-10 FR-10-02) ───────────────────────────
    /// <summary>
    /// Full price breakdown as JSON — stored once at order creation.
    /// MUST NEVER be modified after the order is placed.
    /// </summary>
    public string PriceSnapshotJson { get; set; } = "{}";

    // ── Return eligibility (MOD-10 FR-10-18) ────────────────────────────────
    /// <summary>Return window in days (default 7; 0 for MTO items).</summary>
    public int ReturnWindowDays { get; set; } = 7;

    /// <summary>Made-to-order items are NOT eligible for return.</summary>
    public bool IsMadeToOrder { get; set; } = false;

    // Navigation
    public Order Order { get; set; } = null!;
}
