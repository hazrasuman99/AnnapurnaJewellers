using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UserService.Models;

namespace UserService.Data.Configuration
{
    public class AddressConfiguration : IEntityTypeConfiguration<Address>
    {
        public void Configure(EntityTypeBuilder<Address> builder)
        {
            builder.ToTable("Addresses");

            builder.HasKey(a => a.Id);

            builder.Property(a => a.Label)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(a => a.RecipientName)
                   .IsRequired()
                   .HasMaxLength(150);

            builder.Property(a => a.RecipientPhone)
                   .IsRequired()
                   .HasMaxLength(15);

            builder.Property(a => a.AddressLine1)
                   .IsRequired()
                   .HasMaxLength(250);

            builder.Property(a => a.AddressLine2)
                   .HasMaxLength(250);

            builder.Property(a => a.City)
                   .IsRequired()
                   .HasMaxLength(100);

            builder.Property(a => a.State)
                   .IsRequired()
                   .HasMaxLength(100);

            builder.Property(a => a.PostalCode)
                   .IsRequired()
                   .HasMaxLength(10);

            builder.Property(a => a.Country)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(a => a.CreatedAt);

            builder.HasOne(a => a.User)
                   .WithMany(u => u.Addresses)
                   .HasForeignKey(a => a.UserId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Optional but useful index
            builder.HasIndex(a => a.UserId);
        }
    }
}
