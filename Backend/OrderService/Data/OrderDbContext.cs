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

            base.OnModelCreating(modelBuilder);
        }
    }

}
