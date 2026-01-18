using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using System.IO;
using UserService.Models;

namespace UserService.Data
{
    public class AuthDbContextFactory : IDesignTimeDbContextFactory<AuthDbContext>
    {
        public AuthDbContext CreateDbContext(string[] args)
        {
            var config = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())
                .AddJsonFile("appsettings.json")
                .Build();

            var optionsBuilder = new DbContextOptionsBuilder<AuthDbContext>();
            optionsBuilder.UseSqlServer(config.GetConnectionString("AuthConnection"));

            return new AuthDbContext(optionsBuilder.Options);
        }

        public static void Seed(WebApplication app)
        {
            using var scope = app.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AuthDbContext>();

            if (!db.Users.Any())
            {
                db.Users.AddRange(
                    new User { Email = "admin@example.com", Password = "admin123", Role = "Admin" },
                    new User { Email = "user@example.com", Password = "user123", Role = "Customer" }
                );
                db.SaveChanges();
            }
        }
    }
}
