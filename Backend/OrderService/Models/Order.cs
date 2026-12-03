using OrderService.Data.Enums;

namespace OrderService.Models;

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

    // Navigation
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<OrderAdminNote> AdminNotes { get; set; } = new List<OrderAdminNote>();
}
