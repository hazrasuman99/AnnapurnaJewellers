using NpgsqlTypes;
using ProductService.Data.Enums;

namespace ProductService.Models
{
    public class Product
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";

        public Guid CategoryId { get; set; }
        public Category Category { get; set; }

        // ── TAX CLASSIFICATION (SOURCE OF TRUTH) ─────────────────────────
        public string? HsnCode { get; set; }   // e.g. "7113"
        public string? SacCode { get; set; }   // e.g. "9988"

        // ── PRD MOD-19: Product Lifecycle Status ──────────────────────────
        /// <summary>
        /// Controls shop visibility and CTA behaviour.
        /// New products start as Draft; must be explicitly set to Available.
        /// </summary>
        public ProductStatus Status { get; set; } = ProductStatus.Draft;

        /// <summary>
        /// Optional date to auto-publish (transition Draft → Available).
        /// Used for COMING_SOON products with a known launch date.
        /// </summary>
        public DateTime? PublishAt { get; set; }

        /// <summary>
        /// MOD-13: PostgreSQL tsvector for full-text search.
        /// Maintained automatically by DB trigger trg_products_search_vector.
        /// </summary>
        public NpgsqlTsVector? SearchVector { get; set; }

        // ── MOD-16: Rating aggregates (denormalised for fast reads) ──────────
        /// <summary>Average of all Approved review ratings (1–5). Null = no reviews yet.</summary>
        public decimal? RatingAverage { get; set; }

        /// <summary>Total Approved reviews.</summary>
        public int RatingCount { get; set; } = 0;

        public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
        public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();
        public ICollection<Review> Reviews { get; set; } = new List<Review>();
    }

}
