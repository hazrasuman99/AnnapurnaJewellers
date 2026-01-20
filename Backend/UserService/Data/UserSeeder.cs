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
                db.Users.Add(new User
                {
                    Email = "admin@annapurna.com",
                    Password = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                    Role = "Admin"
                });

                await db.SaveChangesAsync();
            }
        }
    }
}
