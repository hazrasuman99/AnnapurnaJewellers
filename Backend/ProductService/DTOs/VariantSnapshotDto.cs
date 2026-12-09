namespace ProductService.DTOs
{
    public class VariantSnapshotDto
    {
        public Guid VariantId { get; set; }
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = null!;
        public string MetalType { get; set; } = null!;
        public string JewelleryType { get; set; } = null!;
        public decimal WeightInGrams { get; set; }
        public string PurityName { get; set; } = "";      // e.g. 22K
        public string? PrimaryImageUrl { get; set; }

        // ✅ Pricing snapshot fields
        public decimal MetalRate { get; set; }
        public decimal MakingCharge { get; set; }

        // ✅ Tax codes
        public string? HsnCode { get; set; }
        public string? SacCode { get; set; }

        // ✅ Business rules
        public int PurchaseIntent { get; set; }

        public decimal FinalPrice { get; set; }
    }
}
