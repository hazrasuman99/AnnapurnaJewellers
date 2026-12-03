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

        // MOD-16: Reviews
        public DbSet<Review> Reviews => Set<Review>();
        public DbSet<ReviewHelpfulVote> ReviewHelpfulVotes => Set<ReviewHelpfulVote>();

        // MOD-17: Wishlist
        public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();

        // MOD-20: Hallmarking
        public DbSet<HallmarkCertificate> HallmarkCertificates => Set<HallmarkCertificate>();

        // MOD-25: Review extensions + Q&A
        public DbSet<ReviewReply>      ReviewReplies      => Set<ReviewReply>();
        public DbSet<ReviewReport>     ReviewReports      => Set<ReviewReport>();
        public DbSet<ProductQuestion>  ProductQuestions   => Set<ProductQuestion>();
        public DbSet<ProductAnswer>    ProductAnswers     => Set<ProductAnswer>();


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

            // MOD-16: Review
            modelBuilder.Entity<Review>(e =>
            {
                e.HasKey(r => r.Id);
                // One published review per user per product
                e.HasIndex(r => new { r.ProductId, r.UserId })
                    .IsUnique()
                    .HasDatabaseName("IX_Reviews_ProductId_UserId");
                e.HasIndex(r => r.Status);
                e.HasOne(r => r.Product)
                    .WithMany(p => p.Reviews)
                    .HasForeignKey(r => r.ProductId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.Property(r => r.Rating).HasDefaultValue(5);
                e.Property(r => r.HelpfulVotes).HasDefaultValue(0);
            });

            // Rating aggregate precision on Product
            modelBuilder.Entity<Product>()
                .Property(p => p.RatingAverage)
                .HasPrecision(3, 2);

            // MOD-16: ReviewHelpfulVote
            modelBuilder.Entity<ReviewHelpfulVote>(e =>
            {
                e.HasKey(v => v.Id);
                // One vote per user per review
                e.HasIndex(v => new { v.ReviewId, v.UserId })
                    .IsUnique()
                    .HasDatabaseName("IX_ReviewHelpfulVotes_ReviewId_UserId");
                e.HasOne(v => v.Review)
                    .WithMany(r => r.HelpfulVoteRecords)
                    .HasForeignKey(v => v.ReviewId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // MOD-20: HallmarkCertificate
            modelBuilder.Entity<HallmarkCertificate>(e =>
            {
                e.HasKey(h => h.Id);
                e.HasIndex(h => h.Huid)
                    .IsUnique()
                    .HasDatabaseName("IX_HallmarkCertificates_Huid");
                e.HasIndex(h => h.VariantId)
                    .HasDatabaseName("IX_HallmarkCertificates_VariantId");
                e.HasOne(h => h.Variant)
                    .WithMany(v => v.HallmarkCertificates)
                    .HasForeignKey(h => h.VariantId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.Property(h => h.GrossWeightGrams).HasPrecision(10, 4);
                e.Property(h => h.Huid).HasMaxLength(10);
            });

            // MOD-20: Sku + IsHallmarked on ProductVariant
            modelBuilder.Entity<ProductVariant>(e =>
            {
                e.Property(v => v.Sku).HasMaxLength(100);
                e.Property(v => v.IsHallmarked).HasDefaultValue(false);
            });

            // MOD-25: ReviewReply (1-to-1 with Review)
            modelBuilder.Entity<ReviewReply>(e =>
            {
                e.HasKey(r => r.Id);
                e.HasOne(r => r.Review)
                    .WithOne(rv => rv.Reply)
                    .HasForeignKey<ReviewReply>(r => r.ReviewId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasIndex(r => r.ReviewId)
                    .IsUnique()
                    .HasDatabaseName("IX_ReviewReplies_ReviewId");
                e.Property(r => r.ReplierName).HasMaxLength(200);
                e.Property(r => r.RepliedBy).HasMaxLength(256);
                e.Property(r => r.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                e.Property(r => r.UpdatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // MOD-25: ReviewReport
            modelBuilder.Entity<ReviewReport>(e =>
            {
                e.HasKey(r => r.Id);
                e.HasOne(r => r.Review)
                    .WithMany(rv => rv.Reports)
                    .HasForeignKey(r => r.ReviewId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasIndex(r => r.ReviewId)
                    .HasDatabaseName("IX_ReviewReports_ReviewId");
                e.HasIndex(r => new { r.ReviewId, r.ReportedByUserId })
                    .IsUnique()
                    .HasDatabaseName("IX_ReviewReports_ReviewId_UserId");
                e.Property(r => r.Reason).HasConversion<int>();
                e.Property(r => r.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // MOD-25: ProductQuestion
            modelBuilder.Entity<ProductQuestion>(e =>
            {
                e.HasKey(q => q.Id);
                e.HasOne(q => q.Product)
                    .WithMany()
                    .HasForeignKey(q => q.ProductId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasIndex(q => q.ProductId)
                    .HasDatabaseName("IX_ProductQuestions_ProductId");
                e.HasIndex(q => q.Status)
                    .HasDatabaseName("IX_ProductQuestions_Status");
                e.Property(q => q.AskerName).HasMaxLength(200);
                e.Property(q => q.Status).HasConversion<int>().HasDefaultValue(QuestionStatus.Open);
                e.Property(q => q.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // MOD-25: ProductAnswer
            modelBuilder.Entity<ProductAnswer>(e =>
            {
                e.HasKey(a => a.Id);
                e.HasOne(a => a.Question)
                    .WithMany(q => q.Answers)
                    .HasForeignKey(a => a.QuestionId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasIndex(a => a.QuestionId)
                    .HasDatabaseName("IX_ProductAnswers_QuestionId");
                e.Property(a => a.AnswererName).HasMaxLength(200);
                e.Property(a => a.HelpfulVotes).HasDefaultValue(0);
                e.Property(a => a.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                e.Property(a => a.UpdatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // MOD-17: WishlistItem
            modelBuilder.Entity<WishlistItem>(e =>
            {
                e.HasKey(w => w.Id);
                // One entry per (UserId, ProductId, VariantId)
                e.HasIndex(w => new { w.UserId, w.ProductId, w.VariantId })
                    .IsUnique()
                    .HasDatabaseName("IX_WishlistItems_UserId_ProductId_VariantId");
                e.HasIndex(w => w.UserId)
                    .HasDatabaseName("IX_WishlistItems_UserId");
                e.HasOne(w => w.Product)
                    .WithMany()
                    .HasForeignKey(w => w.ProductId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.HasOne(w => w.Variant)
                    .WithMany()
                    .HasForeignKey(w => w.VariantId)
                    .OnDelete(DeleteBehavior.SetNull)
                    .IsRequired(false);
            });

            base.OnModelCreating(modelBuilder);
        }

    }
}
