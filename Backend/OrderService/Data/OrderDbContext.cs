using Microsoft.EntityFrameworkCore;
using OrderService.Data.Configurations;
using OrderService.Data.Enums;
using OrderService.Models;

namespace OrderService.Data
{
    public class OrderDbContext : DbContext
    {
        public OrderDbContext(DbContextOptions<OrderDbContext> options)
            : base(options)
        {
        }

        public DbSet<Order> Orders => Set<Order>();
        public DbSet<OrderItem> OrderItems => Set<OrderItem>();
        public DbSet<RefundAudit> RefundAudits => Set<RefundAudit>();
        public DbSet<AddressSnapshot> AddressSnapshots => Set<AddressSnapshot>();
        public DbSet<OrderAdminNote> OrderAdminNotes => Set<OrderAdminNote>();
        public DbSet<CheckoutSession> CheckoutSessions => Set<CheckoutSession>();
        public DbSet<OrderStatusHistory> OrderStatusHistories => Set<OrderStatusHistory>();
        public DbSet<OrderSequenceNumber> OrderSequenceNumbers => Set<OrderSequenceNumber>();
        public DbSet<Coupon> Coupons => Set<Coupon>();
        public DbSet<CouponUsage> CouponUsages => Set<CouponUsage>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfiguration(new OrderConfiguration());

            // ── OrderStatusHistory ──────────────────────────────────────────
            modelBuilder.Entity<OrderStatusHistory>(b =>
            {
                b.ToTable("OrderStatusHistories");
                b.HasKey(h => h.Id);
                b.Property(h => h.FromStatus).HasConversion<int>();
                b.Property(h => h.ToStatus).HasConversion<int>();
                b.Property(h => h.ChangedBy).HasMaxLength(256).IsRequired();
                b.Property(h => h.Note).HasMaxLength(1000);
                b.HasOne(h => h.Order)
                 .WithMany(o => o.StatusHistory)
                 .HasForeignKey(h => h.OrderId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(h => h.OrderId).HasDatabaseName("IX_OrderStatusHistories_OrderId");
            });

            // ── OrderSequenceNumber ─────────────────────────────────────────
            modelBuilder.Entity<OrderSequenceNumber>(b =>
            {
                b.ToTable("OrderSequenceNumbers");
                b.HasKey(s => s.Year);
            });

            // ── MOD-14: Coupon ──────────────────────────────────────────────
            modelBuilder.Entity<Coupon>(b =>
            {
                b.ToTable("Coupons");
                b.HasKey(c => c.Id);
                b.Property(c => c.Code).IsRequired().HasMaxLength(50);
                b.HasIndex(c => c.Code).IsUnique().HasDatabaseName("IX_Coupons_Code");
                b.Property(c => c.Value).HasColumnType("numeric(18,2)");
                b.Property(c => c.MaxDiscountAmount).HasColumnType("numeric(18,2)");
                b.Property(c => c.MinOrderAmount).HasColumnType("numeric(18,2)").HasDefaultValue(0m);
                b.Property(c => c.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                b.Property(c => c.IsActive).HasDefaultValue(true);
                b.Property(c => c.Type).HasConversion<int>();
            });

            // ── MOD-14: CouponUsage ─────────────────────────────────────────
            modelBuilder.Entity<CouponUsage>(b =>
            {
                b.ToTable("CouponUsages");
                b.HasKey(u => u.Id);
                b.HasOne(u => u.Coupon)
                 .WithMany(c => c.Usages)
                 .HasForeignKey(u => u.CouponId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(u => u.CouponId).HasDatabaseName("IX_CouponUsages_CouponId");
                b.HasIndex(u => new { u.CouponId, u.UserId }).HasDatabaseName("IX_CouponUsages_CouponId_UserId");
                b.Property(u => u.DiscountApplied).HasColumnType("numeric(18,2)");
                b.Property(u => u.UsedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            base.OnModelCreating(modelBuilder);
        }
    }

}
