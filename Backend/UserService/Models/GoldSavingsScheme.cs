namespace UserService.Models;

/// <summary>
/// MOD-15: Gold Savings Scheme — SIP-style plan where a customer deposits a
/// fixed monthly amount, and the equivalent gold weight is credited at the
/// prevailing rate.  At maturity (or on request) the customer can redeem
/// accumulated weight as jewellery or receive equivalent cash.
/// </summary>
public class GoldSavingsScheme
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    /// <summary>e.g. "24K Gold Savings – 12M"</summary>
    public string SchemeName { get; set; } = string.Empty;

    /// <summary>Target weight to accumulate in grams (optional goal).</summary>
    public decimal? TargetWeightGrams { get; set; }

    /// <summary>Fixed monthly instalment amount in INR.</summary>
    public decimal MonthlyAmount { get; set; }

    /// <summary>Total tenure in months (e.g. 12, 24).</summary>
    public int TenureMonths { get; set; }

    public DateTime StartDate { get; set; }

    /// <summary>Expected end date = StartDate + TenureMonths.</summary>
    public DateTime ExpectedEndDate => StartDate.AddMonths(TenureMonths);

    public GoldSchemeStatus Status { get; set; } = GoldSchemeStatus.Active;

    /// <summary>Sum of all AmountPaid across instalments.</summary>
    public decimal TotalPaid { get; set; } = 0m;

    /// <summary>Cumulative gold weight (grams) credited across instalments.</summary>
    public decimal TotalWeightAccumulatedGrams { get; set; } = 0m;

    /// <summary>Instalments paid so far.</summary>
    public int InstalmentsCompleted { get; set; } = 0;

    /// <summary>Redemption details (populated when Status = Completed or Redeemed).</summary>
    public string? RedemptionNote { get; set; }
    public DateTime? RedeemedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<GoldInstallment> Installments { get; set; } = new List<GoldInstallment>();
}

public enum GoldSchemeStatus
{
    Active      = 0,
    Paused      = 1,
    Completed   = 2,  // All instalments paid; pending redemption
    Redeemed    = 3,  // Weight converted to order / cash
    Cancelled   = 4,
}
