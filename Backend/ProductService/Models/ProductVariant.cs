using ProductService.Data.Enums;

namespace ProductService.Models
{
    public class ProductVariant
    {
        public Guid Id { get; set; }

        public Guid ProductId { get; set; }
        public Product Product { get; set; }

        public Guid MetalPurityId { get; set; }
        public MetalPurity MetalPurity { get; set; }

        public decimal WeightInGrams { get; set; }

        // still per gram
        public decimal MakingChargePerGram { get; set; }

        // optional but recommended
        public decimal FinalPrice { get; set; }

        // 🔥 BUSINESS FLAG (NEW)
        public PurchaseIntent PurchaseIntent { get; set; }
            = PurchaseIntent.Direct;
    }

}
