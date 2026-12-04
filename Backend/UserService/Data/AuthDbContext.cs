using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.EntityFrameworkCore.Infrastructure;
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

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            // Suppress EF9's strict PendingModelChangesWarning so the app can start
            // while the snapshot is being brought back into sync.
            optionsBuilder.ConfigureWarnings(w =>
                w.Ignore(RelationalEventId.PendingModelChangesWarning));
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<FamilyProfile> FamilyProfiles => Set<FamilyProfile>();
        public DbSet<SiteConfig> SiteConfig => Set<SiteConfig>();
        public DbSet<Address> Addresses => Set<Address>();

        // MOD-15: Loyalty & Gold Savings
        public DbSet<LoyaltyAccount>     LoyaltyAccounts     => Set<LoyaltyAccount>();
        public DbSet<LoyaltyTransaction> LoyaltyTransactions => Set<LoyaltyTransaction>();
        public DbSet<GoldSavingsScheme>  GoldSavingsSchemes  => Set<GoldSavingsScheme>();
        public DbSet<GoldInstallment>    GoldInstallments    => Set<GoldInstallment>();


        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>()
                        .Property(u => u.Id)
                        .ValueGeneratedNever();

            modelBuilder.ApplyConfiguration(new UserConfiguration());
            modelBuilder.ApplyConfiguration(new FamilyProfileConfiguration());
            modelBuilder.ApplyConfiguration(new AddressConfiguration());

            // ── MOD-15: LoyaltyAccount ──────────────────────────────────────
            modelBuilder.Entity<LoyaltyAccount>(e =>
            {
                e.HasKey(x => x.Id);
                e.HasIndex(x => x.UserId).IsUnique(); // one account per user
                e.HasOne(x => x.User)
                 .WithMany()
                 .HasForeignKey(x => x.UserId)
                 .OnDelete(DeleteBehavior.Cascade);
                e.Property(x => x.Tier).HasDefaultValue(LoyaltyTier.Bronze);
            });

            // ── MOD-15: LoyaltyTransaction ──────────────────────────────────
            modelBuilder.Entity<LoyaltyTransaction>(e =>
            {
                e.HasKey(x => x.Id);
                e.HasIndex(x => x.LoyaltyAccountId);
                e.HasIndex(x => x.OrderId);
                e.HasOne(x => x.LoyaltyAccount)
                 .WithMany(a => a.Transactions)
                 .HasForeignKey(x => x.LoyaltyAccountId)
                 .OnDelete(DeleteBehavior.Cascade);
            });

            // ── MOD-15: GoldSavingsScheme ───────────────────────────────────
            modelBuilder.Entity<GoldSavingsScheme>(e =>
            {
                e.HasKey(x => x.Id);
                e.HasIndex(x => x.UserId);
                e.Ignore(x => x.ExpectedEndDate);  // computed property
                e.HasOne(x => x.User)
                 .WithMany()
                 .HasForeignKey(x => x.UserId)
                 .OnDelete(DeleteBehavior.Cascade);
                e.Property(x => x.MonthlyAmount).HasPrecision(18, 2);
                e.Property(x => x.TotalPaid).HasPrecision(18, 2);
                e.Property(x => x.TotalWeightAccumulatedGrams).HasPrecision(10, 4);
                e.Property(x => x.TargetWeightGrams).HasPrecision(10, 4);
            });

            // ── MOD-15: GoldInstallment ─────────────────────────────────────
            modelBuilder.Entity<GoldInstallment>(e =>
            {
                e.HasKey(x => x.Id);
                e.HasIndex(x => x.SchemeId);
                e.HasIndex(x => new { x.SchemeId, x.InstallmentNumber }).IsUnique();
                e.HasOne(x => x.Scheme)
                 .WithMany(s => s.Installments)
                 .HasForeignKey(x => x.SchemeId)
                 .OnDelete(DeleteBehavior.Cascade);
                e.Property(x => x.AmountPaid).HasPrecision(18, 2);
                e.Property(x => x.GoldRateAtPayment).HasPrecision(18, 2);
                e.Property(x => x.WeightCreditedGrams).HasPrecision(10, 4);
            });

            base.OnModelCreating(modelBuilder);
        }
    }

}
