namespace OrderService.Models;

/// <summary>
/// PRD MOD-08: Ephemeral checkout session created in Step 1 (price validation).
/// Consumed exactly once in Step 2 (place order). Expires in 15 minutes.
///
/// Flow:
///   Step 1 — POST /api/checkout/validate
///       CartService items → price-check against ProductService → store session
///   Step 2 — POST /api/checkout/place-order  (body includes SessionId)
///       Verify session not used + not expired → create Order → mark Used
/// </summary>
public class CheckoutSession
{
    public Guid Id { get; set; }                     // token passed to client

    public Guid UserId { get; set; }

    // ── Validated line items (JSON-serialised) ───────────────────────────────
    // Stored as a JSON string; deserialized at order-creation time
    public string ItemsJson { get; set; } = "[]";

    // ── Shipping/billing selected in Step 1 ─────────────────────────────────
    public Guid ShippingAddressId { get; set; }
    public Guid BillingAddressId { get; set; }

    // ── Payment method chosen in Step 1 ─────────────────────────────────────
    public string PaymentMethod { get; set; } = "UPI";   // UPI|Card|NetBanking|COD

    // ── Totals locked at validation time ────────────────────────────────────
    public decimal SubTotal { get; set; }
    public decimal GstMetal { get; set; }      // 3%
    public decimal GstMaking { get; set; }     // 5%
    public decimal TotalGst { get; set; }
    public decimal GrandTotal { get; set; }

    // ── Lifecycle ────────────────────────────────────────────────────────────
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }   // CreatedAt + 15 min
    public bool IsUsed { get; set; }           // true once order created
    public Guid? OrderId { get; set; }         // set after order created
}
