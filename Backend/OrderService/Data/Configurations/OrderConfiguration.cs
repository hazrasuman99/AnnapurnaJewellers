using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OrderService.Models;

namespace OrderService.Data.Configurations
{
    public class OrderConfiguration : IEntityTypeConfiguration<Order>
    {
        public void Configure(EntityTypeBuilder<Order> builder)
        {
            builder.ToTable("Orders");

            builder.HasKey(o => o.Id);

            builder.Property(o => o.OrderNumber)
                   .IsRequired()
                   .HasMaxLength(30);

            builder.HasIndex(o => o.OrderNumber)
                   .IsUnique();

            builder.Property(o => o.Status)
                   .HasConversion<int>();

            // 🔥 THIS IS THE IMPORTANT PART 🔥
            builder.OwnsOne(o => o.ShippingAddress, sa =>
            {
                sa.Property(p => p.RecipientName).IsRequired();
                sa.Property(p => p.RecipientPhone).IsRequired();
                sa.Property(p => p.AddressLine1).IsRequired();
                sa.Property(p => p.City).IsRequired();
                sa.Property(p => p.State).IsRequired();
                sa.Property(p => p.PostalCode).IsRequired();
                sa.Property(p => p.Country).IsRequired();
            });

            builder.OwnsOne(o => o.BillingAddress, ba =>
            {
                ba.Property(p => p.RecipientName).IsRequired();
                ba.Property(p => p.RecipientPhone).IsRequired();
                ba.Property(p => p.AddressLine1).IsRequired();
                ba.Property(p => p.City).IsRequired();
                ba.Property(p => p.State).IsRequired();
                ba.Property(p => p.PostalCode).IsRequired();
                ba.Property(p => p.Country).IsRequired();
            });

            builder.Property(o => o.CreatedAt)
                   .HasDefaultValueSql("timezone('utc', now())");
        }
    }

}
