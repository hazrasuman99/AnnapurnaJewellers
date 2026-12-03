namespace ProductService.Models;

/// <summary>
/// Immutable audit log of every gold/silver rate change.
/// One row per change per purity.
/// </summary>
public class RateHistory
{
    public Guid Id { get; set; }

    public Guid MetalPurityId { get; set; }
    public MetalPurity MetalPurity { get; set; } = null!;

    /// <summary>Rate before this change (null if first entry for this purity).</summary>
    public decimal? PreviousRate { get; set; }

    /// <summary>Rate set by this change.</summary>
    public decimal NewRate { get; set; }

    /// <summary>Admin username or "system" for scheduled/auto updates.</summary>
    public string ChangedBy { get; set; } = "admin";

    public DateTime ChangedAt { get; set; }
}
