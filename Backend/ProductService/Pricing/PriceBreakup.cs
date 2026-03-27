namespace ProductService.Pricing;

public class PriceBreakup
{
    public decimal MetalCost { get; init; }
    public decimal DiamondCost { get; init; }
    public decimal MakingCharge { get; init; }
    public decimal WastageCost { get; init; }
    public decimal SubTotal { get; init; }
    public decimal Gst { get; init; }
    public decimal FinalPrice { get; init; }

    public IReadOnlyList<PriceComponent> Components { get; init; } = [];
}
