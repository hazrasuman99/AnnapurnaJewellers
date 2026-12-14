using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using UserService.Models;

namespace UserService.Data
{
    public static class UserSeeder
    {
        public static async Task SeedAdminAsync(IServiceProvider services)
        {
            var db = services.GetRequiredService<AuthDbContext>();

            await db.Database.MigrateAsync(); // 🔑 creates tables

            if (!db.Users.Any(u => u.Role == "Admin"))
            {
                // Only used the first time, on an empty database. On a live server set Seed:AdminEmail
                // and Seed:AdminPassword; the local defaults below are for development only.
                var config = services.GetRequiredService<IConfiguration>();
                db.Users.Add(new User
                {
                    Id = Guid.NewGuid(),
                    Email = config["Seed:AdminEmail"] ?? "admin@annapurna.com",
                    Password = BCrypt.Net.BCrypt.HashPassword(config["Seed:AdminPassword"] ?? "Admin@123"),
                    Role = "Admin"
                });

                await db.SaveChangesAsync();
            }
            if (!db.SiteConfig.Any())
            {
                db.SiteConfig.Add(new SiteConfig
                {
                    Id = Guid.NewGuid(),
                    ExperienceMode = "default",
                    UpdatedAt = DateTime.UtcNow
                });
                await db.SaveChangesAsync();
            }
        }
    }
}
