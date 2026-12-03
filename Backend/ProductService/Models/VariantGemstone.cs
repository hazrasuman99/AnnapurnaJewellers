namespace ProductService.Models;

/// <summary>
/// Gemstone component attached to a product variant.
/// Mirrors VariantDiamond but for coloured stones (Ruby, Emerald, Pearl, etc.)
/// Weight stored in Ratti (1 Ratti = 0.1215g = 0.6075 carats) per PRD MOD-16.
/// </summary>
public class VariantGemstone
{
    public Guid Id { get; set; }

    public Guid ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    /// <summary>e.g. Ruby, Emerald, Sapphire, Pearl, Coral, etc.</summary>
    public string GemstoneType { get; set; } = null!;

    /// <summary>Admin-defined quality: A / AA / AAA, Fine / Commercial, etc.</summary>
    public string Quality { get; set; } = null!;

    /// <summary>Weight in Ratti (the internal unit per PRD).</summary>
    public decimal WeightInRatti { get; set; }

    /// <summary>Quantity (e.g. number of stones). Informational only; pricing is by weight.</summary>
    public int Quantity { get; set; } = 1;
}
