namespace ProductService.Models;

/// <summary>
/// MOD-17: One saved item in a user's wishlist.
/// One entry per (UserId, ProductId, VariantId?) — enforced by unique index.
/// Wishlists are per-user and stored in ProductService (product data lives here).
/// </summary>
public class WishlistItem
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Owner user ID (from UserService).</summary>
    public Guid UserId { get; set; }

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    /// <summary>
    /// Optional: pin to a specific variant (size/metal).
    /// Null means "any variant of this product".
    /// </summary>
    public Guid? VariantId { get; set; }
    public ProductVariant? Variant { get; set; }

    /// <summary>Optional personal note ("gift for mum — 18K yellow gold").</summary>
    public string? Note { get; set; }

    public DateTime AddedAt { get; set; } = DateTime.UtcNow;
}
