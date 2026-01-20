namespace ProductService.Models
{
    public class ProductVariant
    {
        public Guid Id { get; set; }

        public Guid ProductId { get; set; }
        public Product Product { get; set; }

        public Guid MetalId { get; set; }
        public Metal Metal { get; set; }
        public decimal Price { get; set; }

        public decimal WeightInGrams { get; set; }
        public decimal MakingChargePerGram { get; set; }
        public string MakingChargeType { get; set; } = "PerGram";
    }
}
