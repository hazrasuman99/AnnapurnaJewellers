using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using NotificationService.Models;

namespace NotificationService.Data;

public class NotificationDbContext(DbContextOptions<NotificationDbContext> options)
    : DbContext(options)
{
    public DbSet<NotificationLog>        NotificationLogs        => Set<NotificationLog>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder.ConfigureWarnings(w =>
            w.Ignore(RelationalEventId.PendingModelChangesWarning));
    }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<NotificationLog>(b =>
        {
            b.ToTable("NotificationLogs");
            b.HasKey(n => n.Id);
            b.Property(n => n.EventType).HasMaxLength(100).IsRequired();
            b.Property(n => n.Channel).HasMaxLength(20).IsRequired();
            b.Property(n => n.Recipient).HasMaxLength(320).IsRequired();
            b.Property(n => n.Status).HasMaxLength(20).IsRequired();
            b.Property(n => n.ErrorMessage).HasMaxLength(2000);
            b.Property(n => n.CreatedAt)
             .HasDefaultValueSql("timezone('utc', now())");

            b.HasIndex(n => n.OrderId).HasDatabaseName("IX_NotificationLogs_OrderId");
            b.HasIndex(n => n.UserId).HasDatabaseName("IX_NotificationLogs_UserId");
            b.HasIndex(n => new { n.Status, n.NextRetryAt })
             .HasDatabaseName("IX_NotificationLogs_RetryQueue")
             .HasFilter("\"Status\" = 'Failed' AND \"NextRetryAt\" IS NOT NULL");
        });

        mb.Entity<NotificationPreference>(b =>
        {
            b.ToTable("NotificationPreferences");
            b.HasKey(p => p.UserId);
            b.Property(p => p.UpdatedAt)
             .HasDefaultValueSql("timezone('utc', now())");
        });

        base.OnModelCreating(mb);
    }
}
