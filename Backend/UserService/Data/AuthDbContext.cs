using Microsoft.EntityFrameworkCore;
using UserService.Data.Configuration;
using UserService.Models;

namespace UserService.Data
{
    public class AuthDbContext : DbContext
    {
        public AuthDbContext(DbContextOptions<AuthDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<FamilyProfile> FamilyProfiles => Set<FamilyProfile>();
        public DbSet<SiteConfig> SiteConfig => Set<SiteConfig>();
        public DbSet<Address> Addresses => Set<Address>();


        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>()
                        .Property(u => u.Id)
                        .ValueGeneratedNever();

            modelBuilder.ApplyConfiguration(new UserConfiguration());
            modelBuilder.ApplyConfiguration(new FamilyProfileConfiguration());
            modelBuilder.ApplyConfiguration(new AddressConfiguration());


            base.OnModelCreating(modelBuilder);
        }
    }

}
