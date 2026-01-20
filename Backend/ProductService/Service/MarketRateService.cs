using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service
{
    public class MarketRateService
    {
        private readonly ProductDbContext _db;

        public MarketRateService(ProductDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Admin provides base purity price (eg: 24K Gold).
        /// System derives and upserts prices for all purities of that metal.
        /// </summary>
        public async Task UpdateBasePurityRateAsync(
            Guid basePurityId,
            decimal basePricePerGram)
        {
            var basePurity = await _db.MetalPurities
                .Include(p => p.Metal)
                .FirstOrDefaultAsync(p => p.Id == basePurityId);

            if (basePurity == null)
                throw new Exception("Base purity not found");

            // Fetch all purities of the same metal (Gold)
            var allPurities = await _db.MetalPurities
                .Where(p => p.MetalId == basePurity.MetalId)
                .ToListAsync();

            foreach (var purity in allPurities)
            {
                // 🔑 Core derivation logic
                var derivedPrice =
                    basePricePerGram * purity.PurityFactor;

                var rate = await _db.MarketRates
                    .FirstOrDefaultAsync(r => r.MetalPurityId == purity.Id);

                if (rate == null)
                {
                    rate = new MarketRate
                    {
                        Id = Guid.NewGuid(),
                        MetalPurityId = purity.Id,
                        PricePerGram = derivedPrice,
                        UpdatedAt = DateTime.UtcNow
                    };

                    _db.MarketRates.Add(rate);
                }
                else
                {
                    rate.PricePerGram = derivedPrice;
                    rate.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _db.SaveChangesAsync();
        }
    }
}
