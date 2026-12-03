using OrderService.Data.Enums;

namespace OrderService.Models;

// Forward-declare to avoid circular using
// OrderStatusHistory is in the same namespace

public class Order
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    // Snapshotted at order creation from JWT claims — used by email service
    // so admin endpoints don't need to call UserService.
    public string CustomerEmail { get; set; } = "";
    public string CustomerName  { get; set; } = "";

    public string OrderNumber { get; set; } = null!; // Human-readable

    public OrderStatus Status { get; set; }

    // Financials (finalized)
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }

    // MOD-14: Coupon applied at checkout
    public Guid? CouponId { get; set; }
    public string? CouponCode { get; set; }

    // Exchange support
    public bool IsExchangeOrder { get; set; }
    public Guid? ExchangedFromOrderId { get; set; }

    // Address snapshots
    public AddressSnapshot ShippingAddress { get; set; } = null!;
    public AddressSnapshot BillingAddress { get; set; } = null!;

    // 🕒 Delivery Promise (NEW — IMMUTABLE)
    public DateTime PromisedDeliveryFrom { get; set; }
    public DateTime PromisedDeliveryTo { get; set; }
    public OrderPromiseBasis PromiseBasis { get; set; }
    public DateTime PromiseCalculatedAt { get; set; }

    // 🆕 PAYMENT CONTROL
    public bool IsPaymentExpired { get; set; }
    public DateTime? PaymentExpiresAt { get; set; }
    public DateTime? PaymentInitiatedAt { get; set; }
    public int PaymentRetryCount { get; set; } // 🆕


    public DateTime CreatedAt { get; set; }

    // ── Shipping Details (MOD-10 FR-10-16) ──────────────────────────────────
    /// <summary>Courier company name e.g. "Blue Dart", "DTDC".</summary>
    public string? CourierName { get; set; }

    /// <summary>Tracking ID / AWB number entered by admin.</summary>
    public string? TrackingId { get; set; }

    /// <summary>Courier's tracking URL (optional — admin may paste it).</summary>
    public string? TrackingUrl { get; set; }

    /// <summary>Estimated delivery date communicated to customer.</summary>
    public DateTime? EstimatedDeliveryDate { get; set; }

    /// <summary>When the order was handed to the courier.</summary>
    public DateTime? ShippedAt { get; set; }

    /// <summary>When the customer confirmed delivery.</summary>
    public DateTime? DeliveredAt { get; set; }

    // ── Return / Cancellation (MOD-10 FR-10-18) ──────────────────────────────
    /// <summary>Reason provided when customer cancels or requests return.</summary>
    public string? CancellationReason { get; set; }

    /// <summary>When the cancellation or return request was made.</summary>
    public DateTime? CancelledAt { get; set; }

    // ── Return tracking (MOD-11) ─────────────────────────────────────────────
    /// <summary>When the customer submitted the return request.</summary>
    public DateTime? ReturnRequestedAt { get; set; }

    /// <summary>Reason for the return (from customer).</summary>
    public string? ReturnReason { get; set; }

    /// <summary>When admin approved the return.</summary>
    public DateTime? ReturnApprovedAt { get; set; }

    /// <summary>Admin note given to the customer on approval (pickup instructions etc.).</summary>
    public string? ReturnApprovalNote { get; set; }

    /// <summary>Courier name used for return pickup.</summary>
    public string? ReturnCourierName { get; set; }

    /// <summary>AWB / tracking ID for the return shipment.</summary>
    public string? ReturnTrackingId { get; set; }

    /// <summary>When the return courier confirmed pickup.</summary>
    public DateTime? ReturnPickedAt { get; set; }

    // ── Refund tracking (MOD-11) ─────────────────────────────────────────────
    /// <summary>Refund amount decided by admin (may be partial).</summary>
    public decimal? RefundAmount { get; set; }

    /// <summary>When the refund was initiated via payment gateway.</summary>
    public DateTime? RefundInitiatedAt { get; set; }

    /// <summary>Gateway transaction / reference ID for the refund.</summary>
    public string? RefundTransactionId { get; set; }

    /// <summary>When the gateway confirmed the refund was settled.</summary>
    public DateTime? RefundCompletedAt { get; set; }

    /// <summary>Admin note attached to the refund (reason, partial notes etc.).</summary>
    public string? RefundNote { get; set; }

    // Navigation
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<OrderAdminNote> AdminNotes { get; set; } = new List<OrderAdminNote>();
    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = new List<OrderStatusHistory>();
}
