using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service
{
    public class PriceRefreshService
    {
        private readonly ProductDbContext _db;

        public PriceRefreshService(ProductDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Refreshes prices for ALL variants of a metal
        /// when the base purity price changes (e.g., 24K Gold).
        /// </summary>
        public async Task RefreshPricesForBasePurityAsync(Guid basePurityId)
        {
            var basePurity = await _db.MetalPurities
                .Include(p => p.Metal)
                .FirstOrDefaultAsync(p => p.Id == basePurityId);

            if (basePurity == null)
                return;

            // 🔒 HARD GUARD: ONLY GOLD IS DERIVED
            if (basePurity.Metal.Name != "Gold")
                return;

            var metalId = basePurity.MetalId;

            // All purities of GOLD
            var purityIds = await _db.MetalPurities
                .Where(p => p.MetalId == metalId)
                .Select(p => p.Id)
                .ToListAsync();

            var rates = await _db.MarketRates
                .Where(r => purityIds.Contains(r.MetalPurityId))
                .ToListAsync();

            var variants = await _db.ProductVariants
                .Where(v => purityIds.Contains(v.MetalPurityId))
                .ToListAsync();

            foreach (var variant in variants)
            {
                variant.FinalPrice = PriceCalculator.Calculate(_db, variant);
            }

            await _db.SaveChangesAsync();
        }

        public async Task RefreshPricesForDiamondsAsync()
        {
            var variants = await _db.ProductVariants
                .Where(v =>
                    _db.VariantDiamonds
                        .Any(d => d.ProductVariantId == v.Id))
                .AsTracking()
                .ToListAsync();

            foreach (var variant in variants)
            {
                variant.FinalPrice = PriceCalculator.Calculate(_db, variant);
            }

            await _db.SaveChangesAsync();
        }

    }
}
