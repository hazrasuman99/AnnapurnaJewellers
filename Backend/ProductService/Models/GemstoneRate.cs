namespace ProductService.Models;

/// <summary>
/// Rate per unit weight for a gemstone type + quality combination.
/// Weight unit is stored with the rate (Ratti or Carat).
/// </summary>
public class GemstoneRate
{
    public Guid Id { get; set; }

    /// <summary>e.g. Ruby, Emerald, Sapphire, Pearl, Coral, etc.</summary>
    public string GemstoneType { get; set; } = null!;

    /// <summary>Admin-defined quality label per type: A / AA / AAA for pearls; Fine / Commercial for rubies; etc.</summary>
    public string Quality { get; set; } = null!;

    /// <summary>Rate amount per unit.</summary>
    public decimal RatePerUnit { get; set; }

    /// <summary>The unit this rate is expressed in: "Ratti" or "Carat".</summary>
    public string RateUnit { get; set; } = "Ratti";

    public DateTime UpdatedAt { get; set; }
}
