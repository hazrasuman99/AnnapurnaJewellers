namespace ProductService.Models;

/// <summary>
/// Audit trail for every stock change on a ProductVariant.
/// One row per atomic movement; quantity is signed (positive = increase, negative = decrease).
/// </summary>
public class StockMovementLog
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;

    /// <summary>Restock / Reserve / Release / Confirm / Adjustment</summary>
    public StockMovementType MovementType { get; set; }

    /// <summary>
    /// Signed change to StockQuantity (positive for restock/adjustment-up,
    /// negative for confirm/adjustment-down). Reserve/Release affect ReservedQuantity
    /// and do NOT change StockQuantity, but the absolute reservation delta is stored here.
    /// </summary>
    public int Quantity { get; set; }

    /// <summary>Linked order, if applicable.</summary>
    public Guid? OrderId { get; set; }

    public string? Note { get; set; }

    /// <summary>Admin user email or "system".</summary>
    public string CreatedBy { get; set; } = "system";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum StockMovementType
{
    /// <summary>Admin restocked the shelf (increases StockQuantity).</summary>
    Restock = 0,

    /// <summary>OrderService placed a hold when order was confirmed (increases ReservedQuantity).</summary>
    Reserve = 1,

    /// <summary>OrderService released hold on cancel or return (decreases ReservedQuantity).</summary>
    Release = 2,

    /// <summary>OrderService confirms delivery — deducts from both Stock and Reserved.</summary>
    Confirm = 3,

    /// <summary>Manual admin correction (can be positive or negative on StockQuantity).</summary>
    Adjustment = 4,
}
