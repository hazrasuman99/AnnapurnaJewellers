using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PaymentService.Models;

namespace PaymentService.Data.Configurations
{
    public class RefundConfiguration : IEntityTypeConfiguration<Refund>
    {
        public void Configure(EntityTypeBuilder<Refund> builder)
        {
            builder.ToTable("Refunds");

            builder.HasKey(r => r.Id);

            builder.Property(r => r.Amount)
                   .HasPrecision(12, 2);

            builder.Property(r => r.Status)
                   .HasConversion<int>();

            builder.Property(r => r.CreatedAt)
                   .HasDefaultValueSql("timezone('utc', now())");

            builder.HasOne(r => r.Payment)
                   .WithMany()
                   .HasForeignKey(r => r.PaymentId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
