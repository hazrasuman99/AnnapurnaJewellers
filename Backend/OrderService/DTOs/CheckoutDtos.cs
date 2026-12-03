namespace OrderService.DTOs;

// ═══════════════════════════════════════════════════════════════════════════
//  STEP 1 — Validate cart + lock prices
// ═══════════════════════════════════════════════════════════════════════════

/// <summary>
/// Client sends cart contents (from CartService) for server-side price validation.
/// </summary>
public class CheckoutValidateRequest
{
    public List<CheckoutItemRequest> Items { get; set; } = [];

    public Guid ShippingAddressId { get; set; }
    public Guid BillingAddressId { get; set; }

    /// <summary>UPI | Card | NetBanking | COD</summary>
    public string PaymentMethod { get; set; } = "UPI";
}

public class CheckoutItemRequest
{
    public Guid ProductVariantId { get; set; }
    public int Quantity { get; set; }

    /// <summary>
    /// Price the client currently shows the user (from cart LockedPrice).
    /// Server validates this against live ProductService price.
    /// </summary>
    public decimal ClientUnitPrice { get; set; }
}

/// <summary>
/// Response from Step 1.
/// On success: CheckoutSessionId that must be passed to Step 2.
/// On PRICE_CHANGED: returns the diff so the UI can show a banner.
/// </summary>
public class CheckoutValidateResponse
{
    public bool IsValid { get; set; }

    // ── On success ────────────────────────────────────────────────────────
    public Guid? CheckoutSessionId { get; set; }   // pass to place-order
    public DateTime? ExpiresAt { get; set; }        // 15 min from now

    // ── Validated totals (confirmed prices) ──────────────────────────────
    public List<CheckoutValidatedItem> ValidatedItems { get; set; } = [];
    public decimal SubTotal { get; set; }
    public decimal GstMetal { get; set; }
    public decimal GstMaking { get; set; }
    public decimal TotalGst { get; set; }
    public decimal GrandTotal { get; set; }

    // ── On price change ───────────────────────────────────────────────────
    public List<PriceChangedItem> PriceChanges { get; set; } = [];
}

public class CheckoutValidatedItem
{
    public Guid ProductVariantId { get; set; }
    public string ProductName { get; set; } = "";
    public string PurityName { get; set; } = "";
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }      // authoritative live price
    public decimal LineTotal { get; set; }
    public decimal GstMetal { get; set; }
    public decimal GstMaking { get; set; }
    public decimal TotalGst { get; set; }
}

public class PriceChangedItem
{
    public Guid ProductVariantId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal OldPrice { get; set; }
    public decimal NewPrice { get; set; }
    public decimal Difference { get; set; }
}

// ═══════════════════════════════════════════════════════════════════════════
//  STEP 2 — Place order using validated session
// ═══════════════════════════════════════════════════════════════════════════

public class PlaceOrderRequest
{
    /// <summary>Returned by Step 1 — ties this order to validated prices.</summary>
    public Guid CheckoutSessionId { get; set; }

    // Optional override: client may change payment method between steps
    public string? PaymentMethodOverride { get; set; }
}

public class PlaceOrderResponse
{
    public Guid OrderId { get; set; }
    public string OrderNumber { get; set; } = "";
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "";
    public bool RequiresConfirmation { get; set; }
    public DateTime? PaymentExpiresAt { get; set; }

    // For COD orders
    public bool IsCod { get; set; }

    // For high-value orders requiring confirmation before payment
    public string? ConfirmationMessage { get; set; }
}

// ═══════════════════════════════════════════════════════════════════════════
//  CHECKOUT SESSION STATUS (GET)
// ═══════════════════════════════════════════════════════════════════════════

public class CheckoutSessionStatusResponse
{
    public Guid SessionId { get; set; }
    public bool IsValid { get; set; }     // false if expired or used
    public bool IsExpired { get; set; }
    public bool IsUsed { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int SecondsRemaining { get; set; }
    public decimal GrandTotal { get; set; }
}
