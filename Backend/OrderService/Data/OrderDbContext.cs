using Microsoft.EntityFrameworkCore;
using OrderService.Models;
using OrderService.Data.Configurations;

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


        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfiguration(new OrderConfiguration());

            base.OnModelCreating(modelBuilder);
        }
    }

}
