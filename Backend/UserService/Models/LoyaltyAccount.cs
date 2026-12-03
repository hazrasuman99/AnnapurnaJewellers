namespace UserService.Models;

/// <summary>
/// MOD-15: One loyalty account per user. Created lazily on first earn.
/// Points are whole integers; 1 point ≈ ₹1 redemption value (configurable via SiteConfig).
/// </summary>
public class LoyaltyAccount
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    /// <summary>Current spendable balance.</summary>
    public int PointsBalance { get; set; } = 0;

    /// <summary>Total points ever earned (for tier calculation).</summary>
    public int LifetimePointsEarned { get; set; } = 0;

    public LoyaltyTier Tier { get; set; } = LoyaltyTier.Bronze;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<LoyaltyTransaction> Transactions { get; set; } = new List<LoyaltyTransaction>();
}

public enum LoyaltyTier
{
    Bronze   = 0,   // 0–4,999 lifetime points
    Silver   = 1,   // 5,000–19,999
    Gold     = 2,   // 20,000–49,999
    Platinum = 3,   // 50,000+
}
