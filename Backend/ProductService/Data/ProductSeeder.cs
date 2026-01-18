using ProductService.Models;

namespace ProductService.Data
{
    public static class ProductSeeder
    {
        public static void SeedInitialData(WebApplication app)
        {
            using var scope = app.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ProductDbContext>();

            if (!db.Products.Any())
            {
                db.Products.AddRange(
                    new Product
                    {
                        Id = Guid.NewGuid(),
                        Name = "22K Gold Necklace",
                        Description = "Elegant traditional gold necklace.",
                        Category = "Gold",
                        Price = 74999.00M
                    },
                    new Product
                    {
                        Id = Guid.NewGuid(),
                        Name = "Sterling Silver Ring",
                        Description = "Classic silver ring with intricate design.",
                        Category = "Silver",
                        Price = 1599.00M
                    },
                    new Product
                    {
                        Id = Guid.NewGuid(),
                        Name = "Gold Stud Earrings",
                        Description = "Small 22K gold stud earrings for daily wear.",
                        Category = "Gold",
                        Price = 4999.00M
                    },
                    new Product
                    {
                        Id = Guid.NewGuid(),
                        Name = "Silver Anklet",
                        Description = "Traditional oxidized silver anklet pair.",
                        Category = "Silver",
                        Price = 2199.00M
                    }
                );

                db.SaveChanges();
            }
        }
    }
}
