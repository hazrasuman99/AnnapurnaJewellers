using Microsoft.EntityFrameworkCore;
using ProductService.Models;

namespace ProductService.Data
{
    public class ProductDbContext : DbContext
    {
        public ProductDbContext(DbContextOptions<ProductDbContext> options)
            : base(options) { }

        public DbSet<Category> Categories => Set<Category>();
        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
        public DbSet<Metal> Metals => Set<Metal>();
        public DbSet<ProductImage> ProductImages => Set<ProductImage>();
        public DbSet<MetalPurity> MetalPurities => Set<MetalPurity>();
        public DbSet<MarketRate> MarketRates => Set<MarketRate>();
        public DbSet<VariantDiamond> VariantDiamonds => Set<VariantDiamond>();
        public DbSet<DiamondRate> DiamondRates => Set<DiamondRate>();
        public DbSet<RateHistory> RateHistories => Set<RateHistory>();
        public DbSet<GemstoneRate> GemstoneRates => Set<GemstoneRate>();
        public DbSet<VariantGemstone> VariantGemstones => Set<VariantGemstone>();
        public DbSet<StockMovementLog> StockMovementLogs => Set<StockMovementLog>();


        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<MetalPurity>()
                .HasOne(mp => mp.Metal)
                .WithMany()
                .HasForeignKey(mp => mp.MetalId);

            modelBuilder.Entity<MarketRate>()
                .HasOne(mr => mr.MetalPurity)
                .WithMany()
                .HasForeignKey(mr => mr.MetalPurityId);

            // MOD-12: StockMovementLog
            modelBuilder.Entity<StockMovementLog>(e =>
            {
                e.HasKey(s => s.Id);
                e.HasOne(s => s.Variant)
                    .WithMany()
                    .HasForeignKey(s => s.VariantId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasIndex(s => s.VariantId);
                e.HasIndex(s => new { s.VariantId, s.CreatedAt })
                    .HasDatabaseName("IX_StockMovementLogs_VariantId_CreatedAt");
                e.Property(s => s.CreatedAt)
                    .HasDefaultValueSql("timezone('utc', now())");
            });

            // MOD-13: SearchVector on Product (tsvector, GIN, trigger-maintained)
            modelBuilder.Entity<Product>()
                .HasIndex(p => p.SearchVector)
                .HasDatabaseName("IX_Products_SearchVector")
                .HasMethod("GIN");
            modelBuilder.Entity<Product>()
                .Property(p => p.SearchVector)
                .HasColumnType("tsvector");

            // MOD-12: stock fields on ProductVariant with defaults
            modelBuilder.Entity<ProductVariant>(e =>
            {
                e.Property(v => v.StockQuantity).HasDefaultValue(0);
                e.Property(v => v.ReservedQuantity).HasDefaultValue(0);
                e.Property(v => v.LowStockThreshold).HasDefaultValue(2);
                e.Property(v => v.IsMadeToOrder).HasDefaultValue(false);
                e.Ignore(v => v.AvailableQuantity); // computed, not persisted
            });

            base.OnModelCreating(modelBuilder);
        }

    }
}
