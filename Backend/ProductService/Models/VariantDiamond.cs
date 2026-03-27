namespace ProductService.Models;

public class VariantDiamond
{
    public Guid Id { get; set; }
    public Guid ProductVariantId { get; set; }

    public decimal Carat { get; set; }

    public string Cut { get; set; } = null!;
    public string Color { get; set; } = null!;
    public string Clarity { get; set; } = null!;

    public ProductVariant ProductVariant { get; set; } = null!;
}
