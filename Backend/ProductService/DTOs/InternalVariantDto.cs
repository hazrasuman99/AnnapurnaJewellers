namespace ProductService.DTOs
{
    public class InternalVariantDto
    {
        public Guid VariantId { get; set; }
        public Guid ProductId { get; set; }

        public string ProductName { get; set; } = null!;

        public string JewelleryType { get; set; } = null!;
        public string MetalType { get; set; } = null!;
        public string Purity { get; set; } = null!;
        public string? StoneType { get; set; }

        public decimal MetalWeight { get; set; }
        public decimal MetalRate { get; set; }

        public decimal StoneWeight { get; set; }
        public decimal StoneRate { get; set; }

        public decimal MakingCharge { get; set; }
        public decimal FinalPrice { get; set; }
    }
}
