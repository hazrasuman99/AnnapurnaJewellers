namespace OrderService.Models;

/// <summary>
/// MOD-14: One row per successful coupon redemption.
/// Used to enforce MaxUses and MaxUsesPerUser limits.
/// </summary>
public class CouponUsage
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid CouponId { get; set; }
    public Coupon Coupon { get; set; } = null!;

    public Guid UserId { get; set; }
    public Guid OrderId { get; set; }

    /// <summary>Actual discount applied to this order.</summary>
    public decimal DiscountApplied { get; set; }

    public DateTime UsedAt { get; set; } = DateTime.UtcNow;
}
