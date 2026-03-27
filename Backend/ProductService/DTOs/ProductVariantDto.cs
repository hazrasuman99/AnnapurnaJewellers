using ProductService.Data.Enums;

namespace ProductService.DTOs
{
    public class ProductVariantDto
    {
        public Guid VariantId { get; set; }

        public Guid MetalPurityId { get; set; }
        public string MetalName { get; set; } = "";
        public string PurityName { get; set; } = "";

        public decimal WeightInGrams { get; set; }
        public decimal FinalPrice { get; set; }
        // 🔥 UI DRIVES FROM THIS
        public PurchaseIntent PurchaseIntent { get; set; }
    }
}
