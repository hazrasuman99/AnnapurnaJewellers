using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UserService.Models;

namespace UserService.Data.Configuration
{
    public class FamilyProfileConfiguration
    : IEntityTypeConfiguration<FamilyProfile>
    {
        public void Configure(EntityTypeBuilder<FamilyProfile> builder)
        {
            builder.ToTable("FamilyProfiles");

            builder.HasKey(fp => fp.Id);

            builder.Property(fp => fp.Label)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(fp => fp.Gender)
                   .HasConversion<int>();

            builder.Property(fp => fp.Relationship)
                   .HasConversion<int>();

            builder.Property(fp => fp.JewelleryPreferences)
                   .HasConversion<int>();

            builder.Property(fp => fp.RingSize)
                   .HasPrecision(5, 2);

            builder.Property(fp => fp.BangleSize)
                   .HasPrecision(5, 2);

            builder.Property(fp => fp.Notes)
                   .HasMaxLength(500);

            builder.Property(fp => fp.CreatedAt);

            builder.HasOne(fp => fp.User)
                   .WithMany(u => u.FamilyProfiles)
                   .HasForeignKey(fp => fp.UserId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }


}
