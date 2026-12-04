using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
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

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            optionsBuilder.ConfigureWarnings(w =>
                w.Ignore(RelationalEventId.PendingModelChangesWarning));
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

        // MOD-21: Custom Orders
        public DbSet<CustomOrderRequest> CustomOrderRequests => Set<CustomOrderRequest>();
        public DbSet<CustomOrderMessage> CustomOrderMessages => Set<CustomOrderMessage>();
        public DbSet<CustomOrderStatusHistory> CustomOrderStatusHistories => Set<CustomOrderStatusHistory>();

        // MOD-23: Shipments
        public DbSet<Shipment> Shipments => Set<Shipment>();
        public DbSet<ShipmentTrackingEvent> ShipmentTrackingEvents => Set<ShipmentTrackingEvent>();

        // MOD-24: Gold Savings Scheme
        public DbSet<GoldScheme> GoldSchemes => Set<GoldScheme>();
        public DbSet<GoldSchemeInstalment> GoldSchemeInstalments => Set<GoldSchemeInstalment>();
        public DbSet<GoldSchemeRedemption> GoldSchemeRedemptions => Set<GoldSchemeRedemption>();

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

            // ── MOD-23: Shipment ────────────────────────────────────────────
            modelBuilder.Entity<Shipment>(b =>
            {
                b.ToTable("Shipments");
                b.HasKey(s => s.Id);
                b.HasOne(s => s.Order)
                 .WithMany()
                 .HasForeignKey(s => s.OrderId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(s => s.OrderId).HasDatabaseName("IX_Shipments_OrderId");
                b.HasIndex(s => s.AwbCode).HasDatabaseName("IX_Shipments_AwbCode");
                b.HasIndex(s => s.ProviderShipmentId).HasDatabaseName("IX_Shipments_ProviderShipmentId");
                b.Property(s => s.Provider).IsRequired().HasMaxLength(50);
                b.Property(s => s.Status).HasConversion<int>().HasDefaultValue(ShipmentStatus.Pending);
                b.Property(s => s.Type).HasConversion<int>().HasDefaultValue(ShipmentType.Forward);
                b.Property(s => s.FreightAmount).HasColumnType("numeric(10,2)");
                b.Property(s => s.ChargedWeight).HasColumnType("numeric(10,3)");
                b.Property(s => s.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                b.Property(s => s.UpdatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-23: ShipmentTrackingEvent ───────────────────────────────
            modelBuilder.Entity<ShipmentTrackingEvent>(b =>
            {
                b.ToTable("ShipmentTrackingEvents");
                b.HasKey(e => e.Id);
                b.HasOne(e => e.Shipment)
                 .WithMany(s => s.TrackingEvents)
                 .HasForeignKey(e => e.ShipmentId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(e => e.ShipmentId).HasDatabaseName("IX_ShipmentTrackingEvents_ShipmentId");
                b.HasIndex(e => new { e.ShipmentId, e.OccurredAt })
                 .HasDatabaseName("IX_ShipmentTrackingEvents_ShipmentId_OccurredAt");
                b.Property(e => e.Status).HasConversion<int>();
                b.Property(e => e.ReceivedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-24: GoldScheme ──────────────────────────────────────────
            modelBuilder.Entity<GoldScheme>(b =>
            {
                b.ToTable("GoldSchemes");
                b.HasKey(g => g.Id);
                b.Property(g => g.SchemeNumber).IsRequired().HasMaxLength(30);
                b.HasIndex(g => g.SchemeNumber).IsUnique().HasDatabaseName("IX_GoldSchemes_SchemeNumber");
                b.HasIndex(g => g.UserId).HasDatabaseName("IX_GoldSchemes_UserId");
                b.HasIndex(g => g.Status).HasDatabaseName("IX_GoldSchemes_Status");
                b.Property(g => g.CustomerName).IsRequired().HasMaxLength(200);
                b.Property(g => g.CustomerEmail).IsRequired().HasMaxLength(200);
                b.Property(g => g.CustomerPhone).IsRequired().HasMaxLength(20);
                b.Property(g => g.MonthlyAmount).HasColumnType("numeric(18,2)");
                b.Property(g => g.TotalPaid).HasColumnType("numeric(18,2)").HasDefaultValue(0m);
                b.Property(g => g.BonusAmount).HasColumnType("numeric(18,2)").HasDefaultValue(0m);
                b.Property(g => g.RedeemableAmount).HasColumnType("numeric(18,2)").HasDefaultValue(0m);
                b.Property(g => g.Status).HasConversion<int>().HasDefaultValue(GoldSchemeStatus.Active);
                b.Property(g => g.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                b.Property(g => g.UpdatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-24: GoldSchemeInstalment ────────────────────────────────
            modelBuilder.Entity<GoldSchemeInstalment>(b =>
            {
                b.ToTable("GoldSchemeInstalments");
                b.HasKey(i => i.Id);
                b.HasOne(i => i.GoldScheme)
                 .WithMany(g => g.Instalments)
                 .HasForeignKey(i => i.GoldSchemeId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(i => i.GoldSchemeId).HasDatabaseName("IX_GoldSchemeInstalments_GoldSchemeId");
                b.HasIndex(i => new { i.GoldSchemeId, i.InstalmentNumber })
                 .IsUnique().HasDatabaseName("IX_GoldSchemeInstalments_GoldSchemeId_Number");
                b.HasIndex(i => i.DueDate).HasDatabaseName("IX_GoldSchemeInstalments_DueDate");
                b.Property(i => i.Amount).HasColumnType("numeric(18,2)");
                b.Property(i => i.Status).HasConversion<int>().HasDefaultValue(InstalmentStatus.Pending);
                b.Property(i => i.PaymentMode).HasMaxLength(50);
                b.Property(i => i.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-24: GoldSchemeRedemption ────────────────────────────────
            modelBuilder.Entity<GoldSchemeRedemption>(b =>
            {
                b.ToTable("GoldSchemeRedemptions");
                b.HasKey(r => r.Id);
                b.HasOne(r => r.GoldScheme)
                 .WithOne(g => g.Redemption)
                 .HasForeignKey<GoldSchemeRedemption>(r => r.GoldSchemeId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(r => r.GoldSchemeId).IsUnique().HasDatabaseName("IX_GoldSchemeRedemptions_GoldSchemeId");
                b.Property(r => r.AmountRedeemed).HasColumnType("numeric(18,2)");
                b.Property(r => r.RedeemedBy).IsRequired().HasMaxLength(256);
                b.Property(r => r.RedeemedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-21: CustomOrderRequest ──────────────────────────────────
            modelBuilder.Entity<CustomOrderRequest>(b =>
            {
                b.ToTable("CustomOrderRequests");
                b.HasKey(c => c.Id);
                b.Property(c => c.RequestNumber).IsRequired().HasMaxLength(30);
                b.HasIndex(c => c.RequestNumber).IsUnique().HasDatabaseName("IX_CustomOrderRequests_RequestNumber");
                b.HasIndex(c => c.UserId).HasDatabaseName("IX_CustomOrderRequests_UserId");
                b.HasIndex(c => c.Status).HasDatabaseName("IX_CustomOrderRequests_Status");
                b.Property(c => c.CustomerName).IsRequired().HasMaxLength(200);
                b.Property(c => c.CustomerEmail).IsRequired().HasMaxLength(200);
                b.Property(c => c.CustomerPhone).IsRequired().HasMaxLength(20);
                b.Property(c => c.JewelleryType).IsRequired().HasMaxLength(100);
                b.Property(c => c.MetalPreference).IsRequired().HasMaxLength(100);
                b.Property(c => c.ApproxWeightGrams).HasColumnType("numeric(10,4)");
                b.Property(c => c.QuotedAmount).HasColumnType("numeric(18,2)");
                b.Property(c => c.AdvanceAmount).HasColumnType("numeric(18,2)");
                b.Property(c => c.BalanceAmount).HasColumnType("numeric(18,2)");
                b.Property(c => c.Status).HasConversion<int>().HasDefaultValue(CustomOrderStatus.Draft);
                b.Property(c => c.CreatedAt).HasDefaultValueSql("timezone('utc', now())");
                b.Property(c => c.UpdatedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-21: CustomOrderMessage ──────────────────────────────────
            modelBuilder.Entity<CustomOrderMessage>(b =>
            {
                b.ToTable("CustomOrderMessages");
                b.HasKey(m => m.Id);
                b.Property(m => m.SenderName).IsRequired().HasMaxLength(200);
                b.Property(m => m.Body).IsRequired();
                b.Property(m => m.Sender).HasConversion<int>();
                b.HasOne(m => m.CustomOrderRequest)
                 .WithMany(c => c.Messages)
                 .HasForeignKey(m => m.CustomOrderRequestId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(m => m.CustomOrderRequestId).HasDatabaseName("IX_CustomOrderMessages_CustomOrderRequestId");
                b.Property(m => m.SentAt).HasDefaultValueSql("timezone('utc', now())");
            });

            // ── MOD-21: CustomOrderStatusHistory ───────────────────────────
            modelBuilder.Entity<CustomOrderStatusHistory>(b =>
            {
                b.ToTable("CustomOrderStatusHistories");
                b.HasKey(h => h.Id);
                b.Property(h => h.FromStatus).HasConversion<int>();
                b.Property(h => h.ToStatus).HasConversion<int>();
                b.Property(h => h.ChangedBy).IsRequired().HasMaxLength(256);
                b.Property(h => h.Note).HasMaxLength(1000);
                b.HasOne(h => h.CustomOrderRequest)
                 .WithMany(c => c.StatusHistory)
                 .HasForeignKey(h => h.CustomOrderRequestId)
                 .OnDelete(DeleteBehavior.Cascade);
                b.HasIndex(h => h.CustomOrderRequestId).HasDatabaseName("IX_CustomOrderStatusHistories_CustomOrderRequestId");
                b.Property(h => h.ChangedAt).HasDefaultValueSql("timezone('utc', now())");
            });

            base.OnModelCreating(modelBuilder);
        }
    }

}
