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

            base.OnModelCreating(modelBuilder);
        }

    }
}
