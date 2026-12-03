namespace CartService.Models;

/// <summary>
/// PRD MOD-07: One line in a cart — a specific product variant.
///
/// Price lock: when an item is added, the live price is captured as LockedPrice
/// and PriceLockExpiresAt is set to Now + 15 minutes.
/// On checkout re-validation, if the live price differs from LockedPrice the
/// customer is warned and LockedPrice is refreshed.
/// </summary>
public class CartItem
{
    public Guid Id { get; set; }

    public Guid CartId { get; set; }
    public Cart Cart { get; set; } = null!;

    /// <summary>References ProductService.ProductVariant.Id</summary>
    public Guid ProductVariantId { get; set; }

    /// <summary>Snapshot of product name at time of adding (denormalised for display).</summary>
    public string ProductName { get; set; } = null!;

    /// <summary>Snapshot of purity name at time of adding.</summary>
    public string PurityName { get; set; } = null!;

    /// <summary>Snapshot of primary image URL at time of adding.</summary>
    public string? ImageUrl { get; set; }

    public int Quantity { get; set; } = 1;

    // ── Price Lock (PRD MOD-07) ──────────────────────────────────────────────
    /// <summary>
    /// Price captured from ProductService at time of add-to-cart.
    /// Held for PriceLockMinutes (default 15) from PriceLockExpiresAt.
    /// </summary>
    public decimal LockedPrice { get; set; }

    /// <summary>When the price lock expires. Refreshed on each cart view.</summary>
    public DateTime PriceLockExpiresAt { get; set; }

    public DateTime AddedAt { get; set; }
}
