using OrderService.Data.Enums;

namespace OrderService.Models;

/// <summary>
/// PRD MOD-10 FR-10-21: Status history with timestamps and actor name.
/// Immutable — records are only inserted, never updated or deleted.
/// </summary>
public class OrderStatusHistory
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }

    public OrderStatus FromStatus { get; set; }
    public OrderStatus ToStatus { get; set; }

    /// <summary>Who made this change: "SYSTEM", admin email, or "CUSTOMER".</summary>
    public string ChangedBy { get; set; } = "SYSTEM";

    /// <summary>Optional note — required when status = Cancelled (reason), Shipped (tracking).</summary>
    public string? Note { get; set; }

    public DateTime ChangedAt { get; set; }

    // Navigation
    public Order Order { get; set; } = null!;
}
