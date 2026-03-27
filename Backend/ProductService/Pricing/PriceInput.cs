namespace ProductService.Pricing;

public class PriceInput
{
    // Metal
    public decimal MetalWeightInGrams { get; init; }
    public decimal MetalRatePerGram { get; init; }

    // Diamonds (can be empty)
    public IReadOnlyList<DiamondInput> Diamonds { get; init; } = [];

    // Making
    public decimal MakingChargePerGram { get; init; }

    // Wastage
    public decimal WastagePercentage { get; init; } // e.g. 5 = 5%

    // Tax
    public decimal GstPercentage { get; init; } = 3;
}

public record DiamondInput(
    decimal Carat,
    decimal RatePerCarat
);
