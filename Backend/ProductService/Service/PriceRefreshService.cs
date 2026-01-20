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
            // 1️⃣ Resolve base purity + metal
            var basePurity = await _db.MetalPurities
                .FirstOrDefaultAsync(p => p.Id == basePurityId);

            if (basePurity == null)
                return;

            var metalId = basePurity.MetalId;

            // 2️⃣ Get all purities of this metal
            var purityIds = await _db.MetalPurities
                .Where(p => p.MetalId == metalId)
                .Select(p => p.Id)
                .ToListAsync();

            // 3️⃣ Load market rates for all purities
            var rates = await _db.MarketRates
                .Where(r => purityIds.Contains(r.MetalPurityId))
                .ToListAsync();

            if (!rates.Any())
                return;

            // 4️⃣ Load all affected variants
            var variants = await _db.ProductVariants
                .Where(v => purityIds.Contains(v.MetalPurityId))
                .ToListAsync();

            // 5️⃣ Recalculate prices
            foreach (var variant in variants)
            {
                var rate = rates
                    .FirstOrDefault(r => r.MetalPurityId == variant.MetalPurityId);

                if (rate == null)
                    continue;

                variant.FinalPrice = PriceCalculator.Calculate(variant, rate);
            }

            await _db.SaveChangesAsync();
        }
    }
}
