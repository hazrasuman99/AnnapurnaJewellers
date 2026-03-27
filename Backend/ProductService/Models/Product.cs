using System.ComponentModel.DataAnnotations;

namespace ProductService.Models
{
    public class Product
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";

        public Guid CategoryId { get; set; }
        public Category Category { get; set; }

        // ✅ TAX CLASSIFICATION (SOURCE OF TRUTH)
        public string? HsnCode { get; set; }   // e.g. "7113"
        public string? SacCode { get; set; }   // e.g. "9988"

        public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
        public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();
    }

}
