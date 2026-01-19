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

            db.Database.Migrate();

            if (db.Products.Any())
                return;

            // -------------------- CATEGORIES --------------------
            var goldCategory = new Category
            {
                Id = Guid.NewGuid(),
                Name = "Gold Jewellery"
            };

            var silverCategory = new Category
            {
                Id = Guid.NewGuid(),
                Name = "Silver Jewellery"
            };

            db.Categories.AddRange(goldCategory, silverCategory);

            // -------------------- METALS --------------------
            var gold22K = new Metal
            {
                Id = Guid.NewGuid(),
                Name = "Gold",
                Purity = "22K",
                Color = "Yellow",
                PricePerGram = 6200
            };

            var silver925 = new Metal
            {
                Id = Guid.NewGuid(),
                Name = "Silver",
                Purity = "925",
                Color = "Silver",
                PricePerGram = 75
            };

            db.Metals.AddRange(gold22K, silver925);

            // -------------------- PRODUCTS --------------------
            var necklace = new Product
            {
                Id = Guid.NewGuid(),
                Name = "22K Gold Necklace",
                Description = "Elegant traditional gold necklace",
                Category = goldCategory,
                Variants =
                {
                    new ProductVariant
                    {
                        Id = Guid.NewGuid(),
                        Metal = gold22K,
                        MakingChargePerGram = 850,
                        MakingChargeType = "PerGram"
                    }
                },
                Images =
                {
                    new ProductImage
                    {
                        Id = Guid.NewGuid(),
                        ImageUrl = "https://dummy-cdn/jewellery/gold-necklace-1.jpg"
                    }
                }
            };

            var silverRing = new Product
            {
                Id = Guid.NewGuid(),
                Name = "Sterling Silver Ring",
                Description = "Classic silver ring with intricate design",
                Category = silverCategory,
                Variants =
                {
                    new ProductVariant
                    {
                        Id = Guid.NewGuid(),
                        Metal = silver925,
                        MakingChargePerGram = 50,
                        MakingChargeType = "Flat"
                    }
                },
                Images =
                {
                    new ProductImage
                    {
                        Id = Guid.NewGuid(),
                        ImageUrl = "https://dummy-cdn/jewellery/silver-ring-1.jpg"
                    }
                }
            };

            db.Products.AddRange(necklace, silverRing);

            db.SaveChanges();
        }
    }
}
