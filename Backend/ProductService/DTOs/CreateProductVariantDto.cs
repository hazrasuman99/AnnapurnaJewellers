using ProductService.Data.Enums;

namespace ProductService.DTOs
{
    public class CreateProductVariantDto
    {
        public Guid MetalId { get; set; }
        public Guid PurityId { get; set; }

        public decimal WeightInGrams { get; set; }
        public decimal MakingChargePerGram { get; set; }
        public PurchaseIntent PurchaseIntent { get; set; }
    }
}
