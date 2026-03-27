namespace OrderService.DTOs
{
    public class VariantSnapshotDto
    {
        public Guid VariantId { get; set; }
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = "";
        public string JewelleryType { get; set; } = "";
        public string MetalType { get; set; } = "";
        public decimal WeightInGrams { get; set; }
        public decimal MetalRate { get; set; }
        public decimal MakingCharge { get; set; }
        public bool IsMadeToOrder { get; set; }
        public bool IsCustomizable { get; set; }
        public int PurchaseIntent { get; set; }
        public string? HsnCode { get; set; }
        public string? SacCode { get; set; }
        public decimal FinalPrice { get; set; }
    }


}
