namespace OrderService.Models;

/// <summary>
/// MOD-14: A promotional coupon code the customer enters at checkout.
/// </summary>
public class Coupon
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Uppercase coupon code, e.g. "DIWALI20".</summary>
    public string Code { get; set; } = null!;

    public string? Description { get; set; }

    public CouponType Type { get; set; }

    /// <summary>
    /// For Flat: amount in INR. For Percentage: 0–100.
    /// Not used for FreeShipping.
    /// </summary>
    public decimal Value { get; set; }

    /// <summary>Cap on percentage discount in INR. Null = no cap.</summary>
    public decimal? MaxDiscountAmount { get; set; }

    /// <summary>Minimum cart subtotal (before tax) required to use this coupon.</summary>
    public decimal MinOrderAmount { get; set; } = 0m;

    /// <summary>Total redemptions allowed across all users. Null = unlimited.</summary>
    public int? MaxUses { get; set; }

    /// <summary>Redemptions per user. Null = unlimited.</summary>
    public int? MaxUsesPerUser { get; set; }

    /// <summary>Null means active from creation.</summary>
    public DateTime? ValidFrom { get; set; }

    /// <summary>Null means never expires.</summary>
    public DateTime? ValidUntil { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Optional JSON array of category IDs this coupon applies to.
    /// Null / empty = all categories.
    /// </summary>
    public string? ApplicableCategoryIdsJson { get; set; }

    /// <summary>
    /// Optional JSON array of product IDs this coupon applies to.
    /// Null / empty = all products.
    /// </summary>
    public string? ApplicableProductIdsJson { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string CreatedBy { get; set; } = "admin";

    public ICollection<CouponUsage> Usages { get; set; } = new List<CouponUsage>();
}

public enum CouponType
{
    /// <summary>Fixed INR amount off the subtotal.</summary>
    Flat = 0,

    /// <summary>Percentage off the subtotal (capped by MaxDiscountAmount if set).</summary>
    Percentage = 1,

    /// <summary>Waives shipping charge (not applicable here — placeholder for delivery integration).</summary>
    FreeShipping = 2,
}
