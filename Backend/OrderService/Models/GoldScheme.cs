namespace OrderService.Models;

/// <summary>
/// MOD-24: Gold Savings Scheme (also called "Gold SIP" / "Jewellery Saving Scheme").
///
/// A customer commits to paying a fixed monthly instalment (e.g. ₹1,000/mo for 11 months).
/// After completing all instalments the merchant contributes one free month worth of gold,
/// giving the customer 12 months of purchasing power to redeem against jewellery.
///
/// One GoldScheme      → many GoldSchemeInstalments  (one per month)
/// One GoldScheme      → one  GoldSchemeRedemption   (when customer buys jewellery)
/// </summary>
public class GoldScheme
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    /// <summary>Human-readable scheme number, e.g. GS-2026-00001.</summary>
    public string SchemeNumber { get; set; } = string.Empty;

    public string CustomerName  { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;

    // ── Scheme parameters ─────────────────────────────────────────────────────
    /// <summary>Fixed monthly instalment amount in INR.</summary>
    public decimal MonthlyAmount { get; set; }

    /// <summary>Total number of customer-paid months (typically 11).</summary>
    public int DurationMonths { get; set; } = 11;

    /// <summary>Bonus months contributed by the merchant (typically 1).</summary>
    public int BonusMonths { get; set; } = 1;

    /// <summary>Day of month on which instalments are due (1–28).</summary>
    public int DueDayOfMonth { get; set; } = 1;

    public DateTime StartDate { get; set; }

    /// <summary>Computed: StartDate + DurationMonths.</summary>
    public DateTime ExpectedEndDate { get; set; }

    // ── Financials ────────────────────────────────────────────────────────────
    /// <summary>Sum of all paid instalments (excluding bonus).</summary>
    public decimal TotalPaid { get; set; }

    /// <summary>Merchant bonus amount (MonthlyAmount × BonusMonths), populated on completion.</summary>
    public decimal BonusAmount { get; set; }

    /// <summary>TotalPaid + BonusAmount — total redeemable value.</summary>
    public decimal RedeemableAmount { get; set; }

    // ── Status ────────────────────────────────────────────────────────────────
    public GoldSchemeStatus Status { get; set; } = GoldSchemeStatus.Active;

    public string? CancellationReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancelledBy { get; set; }

    /// <summary>When all instalments were paid and the scheme matured.</summary>
    public DateTime? MaturedAt { get; set; }

    public string? InternalNotes { get; set; }
    public string? AssignedTo    { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // ── Navigations ───────────────────────────────────────────────────────────
    public ICollection<GoldSchemeInstalment> Instalments { get; set; }
        = new List<GoldSchemeInstalment>();

    public GoldSchemeRedemption? Redemption { get; set; }
}

public enum GoldSchemeStatus
{
    Active      = 0,   // Ongoing, instalments being collected
    Matured     = 1,   // All instalments paid; eligible for redemption
    Redeemed    = 2,   // Redeemed against an order
    Cancelled   = 3,   // Cancelled before completion
    Defaulted   = 4,   // Too many missed instalments
}

// ─────────────────────────────────────────────────────────────────────────────

/// <summary>MOD-24: One monthly instalment for a Gold Savings Scheme.</summary>
public class GoldSchemeInstalment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid GoldSchemeId { get; set; }
    public GoldScheme GoldScheme { get; set; } = null!;

    /// <summary>Sequential instalment number (1-based).</summary>
    public int InstalmentNumber { get; set; }

    public decimal Amount { get; set; }

    public DateTime DueDate { get; set; }

    public InstalmentStatus Status { get; set; } = InstalmentStatus.Pending;

    public DateTime? PaidAt { get; set; }

    /// <summary>Payment reference / transaction ID from payment gateway.</summary>
    public string? PaymentReference { get; set; }

    public string? PaymentMode { get; set; }   // UPI | Card | Cash | NetBanking

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum InstalmentStatus
{
    Pending  = 0,
    Paid     = 1,
    Missed   = 2,   // Due date passed without payment
    Waived   = 3,   // Admin-waived (e.g. error correction)
    Bonus    = 4,   // Merchant-contributed bonus instalment
}

// ─────────────────────────────────────────────────────────────────────────────

/// <summary>MOD-24: Redemption record when a matured scheme is used to purchase jewellery.</summary>
public class GoldSchemeRedemption
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid GoldSchemeId { get; set; }
    public GoldScheme GoldScheme { get; set; } = null!;

    /// <summary>Order against which the scheme value was redeemed.</summary>
    public Guid? OrderId { get; set; }

    /// <summary>Amount redeemed (may be partial if order value > scheme balance).</summary>
    public decimal AmountRedeemed { get; set; }

    public string? Notes { get; set; }

    public DateTime RedeemedAt { get; set; } = DateTime.UtcNow;

    public string RedeemedBy { get; set; } = "admin";
}
