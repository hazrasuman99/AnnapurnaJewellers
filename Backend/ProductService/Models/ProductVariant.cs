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

        /// <summary>
        /// Wastage as % of metal value (e.g. 3 = 3%). PRD MOD-13.
        /// Default 0 for backward compatibility with existing variants.
        /// </summary>
        public decimal WastagePercentage { get; set; } = 0m;

        // optional but recommended
        public decimal FinalPrice { get; set; }

        // 🔥 BUSINESS FLAG (NEW)
        public PurchaseIntent PurchaseIntent { get; set; }
            = PurchaseIntent.Direct;
    }

}
