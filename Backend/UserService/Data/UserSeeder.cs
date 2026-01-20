using Microsoft.AspNetCore.Identity;
using UserService.Models;

namespace UserService.Data
{
    public static class UserSeeder
    {
        public static async Task SeedAdminAsync(IServiceProvider services)
        {
            var userManager = services.GetRequiredService<UserManager<AppUser>>();
            var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();

            // 1️⃣ Ensure Admin role exists
            if (!await roleManager.RoleExistsAsync("Admin"))
            {
                await roleManager.CreateAsync(new IdentityRole("Admin"));
            }

            // 2️⃣ Ensure Admin user exists
            var adminEmail = "admin@annapurna.com";
            var adminPassword = "Admin@123"; // change later

            var adminUser = await userManager.FindByEmailAsync(adminEmail);

            if (adminUser == null)
            {
                adminUser = new AppUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(adminUser, adminPassword);

                if (!result.Succeeded)
                {
                    throw new Exception(
                        "Failed to create admin user: " +
                        string.Join(",", result.Errors.Select(e => e.Description))
                    );
                }

                await userManager.AddToRoleAsync(adminUser, "Admin");
            }
        }
    }
}
