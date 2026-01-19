namespace ProductService.Models
{
    public class Metal
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public string MetalCategory { get; set; } = "";
        public string Color { get; set; } = "";
        public string Purity { get; set; } = "";

        public decimal PricePerGram { get; set; }
    }
}
