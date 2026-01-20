using Microsoft.EntityFrameworkCore;
using ProductService.Models;

namespace ProductService.Data
{
    public static class ProductSeeder
    {
        public static void SeedInitialData(WebApplication app)
        {
            using var scope = app.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ProductDbContext>();

            if (!db.Metals.Any())
            {
                var gold = new Metal { Id = Guid.NewGuid(), Name = "Gold" };
                var silver = new Metal { Id = Guid.NewGuid(), Name = "Silver" };

                db.Metals.AddRange(gold, silver);
                db.SaveChanges();

                // ---------- METAL PURITIES ----------
                var gold24 = new MetalPurity
                {
                    Id = Guid.NewGuid(),
                    MetalId = gold.Id,
                    Name = "24K",
                    PurityFactor = 1.0m
                };

                var gold22 = new MetalPurity
                {
                    Id = Guid.NewGuid(),
                    MetalId = gold.Id,
                    Name = "22K",
                    PurityFactor = 0.916m
                };

                var gold18 = new MetalPurity
                {
                    Id = Guid.NewGuid(),
                    MetalId = gold.Id,
                    Name = "18K",
                    PurityFactor = 0.75m
                };

                db.MetalPurities.AddRange(gold24, gold22, gold18);
                db.SaveChanges();

                // ---------- MARKET RATES (MANUAL FOR NOW) ----------
                db.MarketRates.AddRange(
                    new MarketRate
                    {
                        Id = Guid.NewGuid(),
                        MetalPurityId = gold24.Id,
                        PricePerGram = 7000m,
                        UpdatedAt = DateTime.UtcNow
                    },
                    new MarketRate
                    {
                        Id = Guid.NewGuid(),
                        MetalPurityId = gold22.Id,
                        PricePerGram = 6412m, // 7000 × 0.916
                        UpdatedAt = DateTime.UtcNow
                    },
                    new MarketRate
                    {
                        Id = Guid.NewGuid(),
                        MetalPurityId = gold18.Id,
                        PricePerGram = 5250m, // approx
                        UpdatedAt = DateTime.UtcNow
                    }
                );

                db.SaveChanges();
            }
        }

    }
}
