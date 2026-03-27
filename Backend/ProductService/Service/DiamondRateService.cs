using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service
{
    public class DiamondRateService
    {
        private readonly ProductDbContext _db;
        private readonly PriceRefreshService _priceRefresh;

        public DiamondRateService(
            ProductDbContext db,
            PriceRefreshService priceRefresh)
        {
            _db = db;
            _priceRefresh = priceRefresh;
        }

        public async Task UpsertRateAsync(
            string cut,
            string color,
            string clarity,
            decimal ratePerCarat)
        {
            var existing = await _db.DiamondRates
                .FirstOrDefaultAsync(r =>
                    r.Cut == cut &&
                    r.Color == color &&
                    r.Clarity == clarity);

            if (existing == null)
            {
                existing = new DiamondRate
                {
                    Id = Guid.NewGuid(),
                    Cut = cut,
                    Color = color,
                    Clarity = clarity,
                    RatePerCarat = ratePerCarat,
                    UpdatedAt = DateTime.UtcNow
                };

                _db.DiamondRates.Add(existing);
            }
            else
            {
                existing.RatePerCarat = ratePerCarat;
                existing.UpdatedAt = DateTime.UtcNow;
            }

            await _db.SaveChangesAsync();

            // 🔥 Recalculate all diamond variants
            await _priceRefresh.RefreshPricesForDiamondsAsync();
        }
    }
}
