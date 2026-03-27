namespace ProductService.Models;

public class DiamondRate
{
    public Guid Id { get; set; }

    public string Cut { get; set; } = null!;
    public string Color { get; set; } = null!;
    public string Clarity { get; set; } = null!;

    public decimal RatePerCarat { get; set; }
    public DateTime UpdatedAt { get; set; }
}
