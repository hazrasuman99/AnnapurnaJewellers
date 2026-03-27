using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PaymentService.Models;

namespace PaymentService.Data.Configurations
{
    public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
    {
        public void Configure(EntityTypeBuilder<Payment> builder)
        {
            builder.ToTable("Payments");

            builder.HasKey(p => p.Id);

            builder.Property(p => p.PaymentReference)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.HasIndex(p => p.PaymentReference)
                   .IsUnique();

            builder.Property(p => p.Amount)
                   .HasPrecision(12, 2);

            builder.Property(p => p.Status)
                   .HasConversion<int>();

            builder.Property(p => p.Method)
                   .HasConversion<int>();

            builder.Property(p => p.Provider)
                   .HasConversion<int>();

            builder.Property(p => p.CreatedAt)
                   .HasDefaultValueSql("timezone('utc', now())");
        }
    }
}
