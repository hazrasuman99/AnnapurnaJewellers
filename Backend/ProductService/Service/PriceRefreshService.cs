using Microsoft.EntityFrameworkCore;
using ProductService.Data;

namespace ProductService.Service
{
    public class PriceRefreshService
    {
        private readonly ProductDbContext _db;

        public PriceRefreshService(ProductDbContext db)
        {
            _db = db;
        }

        public async Task RefreshPricesForPurityAsync(Guid metalPurityId)
        {
            var rate = await _db.MarketRates
                .FirstOrDefaultAsync(r => r.MetalPurityId == metalPurityId);

            if (rate == null)
                return;

            var variants = await _db.ProductVariants
                .Where(v => v.MetalPurityId == metalPurityId)
                .ToListAsync();

            foreach (var variant in variants)
            {
                variant.FinalPrice = PriceCalculator.Calculate(variant, rate);
            }

            await _db.SaveChangesAsync();
        }
    }
}
