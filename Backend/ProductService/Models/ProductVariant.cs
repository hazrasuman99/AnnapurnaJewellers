using ProductService.Data.Enums;

namespace ProductService.Models
{
    public class ProductVariant
    {
        public Guid Id { get; set; }

        public Guid ProductId { get; set; }
        public Product Product { get; set; }

        public Guid MetalPurityId { get; set; }
        public MetalPurity MetalPurity { get; set; }

        public decimal WeightInGrams { get; set; }

        // still per gram
        public decimal MakingChargePerGram { get; set; }

        /// <summary>
        /// Wastage as % of metal value (e.g. 3 = 3%). PRD MOD-13.
        /// Default 0 for backward compatibility with existing variants.
        /// </summary>
        public decimal WastagePercentage { get; set; } = 0m;

        // optional but recommended
        public decimal FinalPrice { get; set; }

        // 🔥 BUSINESS FLAG (NEW)
        public PurchaseIntent PurchaseIntent { get; set; }
            = PurchaseIntent.Direct;

        // ── MOD-12: Inventory ──────────────────────────────────────────────────
        /// <summary>Total physical units in stock.</summary>
        public int StockQuantity { get; set; } = 0;

        /// <summary>Units held by active (non-delivered, non-cancelled) orders.</summary>
        public int ReservedQuantity { get; set; } = 0;

        /// <summary>At or below this level, Product.Status flips to LowStock.</summary>
        public int LowStockThreshold { get; set; } = 2;

        /// <summary>When true, stock is treated as infinite (MadeToOrder items).</summary>
        public bool IsMadeToOrder { get; set; } = false;

        /// <summary>Available = StockQuantity - ReservedQuantity (computed).</summary>
        public int AvailableQuantity => IsMadeToOrder ? int.MaxValue : StockQuantity - ReservedQuantity;

        // ── MOD-20: Hallmarking ────────────────────────────────────────────────
        /// <summary>True if at least one Verified hallmark certificate exists.</summary>
        public bool IsHallmarked { get; set; } = false;

        public ICollection<HallmarkCertificate> HallmarkCertificates { get; set; }
            = new List<HallmarkCertificate>();

        public string? Sku { get; set; }
    }

}
