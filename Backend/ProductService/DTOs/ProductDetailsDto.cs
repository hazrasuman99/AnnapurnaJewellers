using ProductService.Data.Enums;

namespace ProductService.DTOs
{
    public class ProductDetailsDto
    {
        public Guid ProductId { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";
        public string Category { get; set; } = "";
        public List<string> Images { get; set; } = new();
        public List<ProductVariantDto> Variants { get; set; } = new();

        // PRD MOD-19
        public string Status { get; set; } = "";
        public string StatusBadge { get; set; } = "";
        public bool CanAddToCart { get; set; }
        public bool ShowNotifyMe { get; set; }
    }
}
