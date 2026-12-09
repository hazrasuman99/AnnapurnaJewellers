using ProductService.Data.Enums;

namespace ProductService.DTOs
{
    public class ProductListItemDto
    {
        public Guid ProductId { get; set; }
        public string Name { get; set; } = "";
        public string Category { get; set; } = "";
        public string PrimaryImageUrl { get; set; } = "";
        public decimal StartingPrice { get; set; }

        // PRD MOD-19
        public string Status { get; set; } = "";
        public string StatusBadge { get; set; } = "";  // e.g. "Only a few left", "Made to Order"

        // Shop "metal" filter: distinct metal names across variants (e.g. "Gold", "Silver")
        public List<string> Metals { get; set; } = new();
        public bool HasDiamond { get; set; }
    }
}
