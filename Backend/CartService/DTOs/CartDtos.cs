namespace CartService.DTOs;

// ── Requests ─────────────────────────────────────────────────────────────────

public record AddToCartRequest(
    Guid ProductVariantId,
    int Quantity = 1
);

public record UpdateCartItemRequest(
    int Quantity
);

public record MergeCartRequest(
    string GuestSessionId   // the guest session to absorb into the user cart
);

// ── Responses ────────────────────────────────────────────────────────────────

/// <summary>
/// Full cart response including GST breakdown and price lock status.
/// PRD MOD-07: show itemised GST on cart.
/// </summary>
public class CartDto
{
    public Guid CartId { get; set; }
    public List<CartItemDto> Items { get; set; } = new();

    // ── Totals ───────────────────────────────────────────────────────────────
    public decimal SubTotal { get; set; }     // sum of (LockedPrice × Qty) before GST
    public decimal TotalGst { get; set; }     // sum of all item GSTs
    public decimal GrandTotal { get; set; }   // SubTotal + TotalGst

    // ── Price lock state ─────────────────────────────────────────────────────
    public bool HasExpiredPrices { get; set; }   // true if any item's lock expired
    public int ItemCount { get; set; }
}

public class CartItemDto
{
    public Guid CartItemId { get; set; }
    public Guid ProductVariantId { get; set; }
    public Guid? ProductId { get; set; }
    public string ProductName { get; set; } = "";
    // What the shop's front end shows and sends to checkout (null when ProductService was unreachable)
    public string? MetalName { get; set; }
    public string? Purity { get; set; }
    public decimal? WeightInGrams { get; set; }
    public int? PurchaseIntent { get; set; }
    public decimal UnitGstMetal { get; set; }
    public decimal UnitGstMaking { get; set; }
    public string PurityName { get; set; } = "";
    public string? ImageUrl { get; set; }
    public int Quantity { get; set; }

    // ── Price lock (PRD MOD-07) ───────────────────────────────────────────────
    public decimal LockedPrice { get; set; }       // per unit, locked at add time
    public decimal LineTotal { get; set; }          // LockedPrice × Quantity
    public DateTime PriceLockExpiresAt { get; set; }
    public bool PriceLockExpired { get; set; }      // true if ExpiresAt < now
    public int PriceLockSecondsRemaining { get; set; }

    // ── Live price (fetched from ProductService for comparison) ──────────────
    public decimal? LivePrice { get; set; }         // null if fetch failed
    public bool PriceChanged { get; set; }          // LivePrice != LockedPrice

    // ── GST breakdown (PRD MOD-07: show on cart) ────────────────────────────
    public decimal GstMetal { get; set; }    // 3% portion
    public decimal GstMaking { get; set; }   // 5% portion
    public decimal TotalGst { get; set; }    // GstMetal + GstMaking
}

/// <summary>
/// Response from ProductService internal endpoint for price + GST breakdown.
/// </summary>
public class VariantPriceSnapshot
{
    public Guid VariantId { get; set; }
    public string ProductName { get; set; } = "";
    public string PurityName { get; set; } = "";
    public string? ImageUrl { get; set; }
    public Guid ProductId { get; set; }
    public string MetalName { get; set; } = "";
    public string Purity { get; set; } = "";
    public decimal WeightInGrams { get; set; }
    public int PurchaseIntent { get; set; }
    public decimal FinalPrice { get; set; }
    public decimal GstMetal { get; set; }
    public decimal GstMaking { get; set; }
    public decimal TotalGst { get; set; }
    public bool IsAvailable { get; set; }   // false if status is not cart-eligible
}
