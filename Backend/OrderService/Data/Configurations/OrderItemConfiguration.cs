using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OrderService.Models;

namespace OrderService.Data.Configurations
{
    public class OrderItemConfiguration
        : IEntityTypeConfiguration<OrderItem>
    {
        public void Configure(EntityTypeBuilder<OrderItem> builder)
        {
            builder.ToTable("OrderItems");

            // --------------------
            // Primary Key
            // --------------------
            builder.HasKey(oi => oi.Id);

            // --------------------
            // Indexes (IMPORTANT)
            // --------------------
            builder.HasIndex(oi => oi.OrderId);
            builder.HasIndex(oi => oi.ProductId);

            // --------------------
            // Core snapshot fields
            // --------------------
            builder.Property(oi => oi.ProductName)
                   .IsRequired()
                   .HasMaxLength(200);

            builder.Property(oi => oi.JewelleryType)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(oi => oi.MetalType)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(oi => oi.StoneType)
                   .HasMaxLength(50);

            // --------------------
            // Quantity
            // --------------------
            builder.Property(oi => oi.Quantity)
                   .IsRequired();

            // --------------------
            // Metal values
            // --------------------
            builder.Property(oi => oi.MetalWeight)
                   .HasPrecision(10, 3)
                   .IsRequired();

            builder.Property(oi => oi.MetalRate)
                   .HasPrecision(10, 2)
                   .IsRequired();

            // --------------------
            // Stone values
            // --------------------
            builder.Property(oi => oi.StoneWeight)
                   .HasPrecision(10, 3);

            builder.Property(oi => oi.StoneRate)
                   .HasPrecision(10, 2);

            // --------------------
            // Charges & totals
            // --------------------
            builder.Property(oi => oi.MakingCharge)
                   .HasPrecision(10, 2)
                   .IsRequired();

            builder.Property(oi => oi.ItemTotal)
                   .HasPrecision(12, 2)
                   .IsRequired();

            // --------------------
            // Relationship
            // --------------------
            builder.HasOne(oi => oi.Order)
                   .WithMany(o => o.Items)
                   .HasForeignKey(oi => oi.OrderId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
