namespace ProductService.Models
{
    public class MarketRate
    {
        public Guid Id { get; set; }

        public Guid MetalPurityId { get; set; }
        public MetalPurity MetalPurity { get; set; }

        public decimal PricePerGram { get; set; }

        public DateTime UpdatedAt { get; set; }
    }

}
