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
        // ✅ REQUIRED FOR ORDER SNAPSHOT
        public string? HsnCode { get; set; }
        public string? SacCode { get; set; }
        public decimal FinalPrice { get; set; }
    }
}
