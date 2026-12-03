using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NotificationService.Data.Migrations;

/// <inheritdoc />
public partial class InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── NotificationPreferences ───────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "NotificationPreferences",
            columns: table => new
            {
                UserId              = table.Column<Guid>(type: "uuid", nullable: false),
                MarketingEmail      = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                MarketingWhatsApp   = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                TransactionalWhatsApp = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                UpdatedAt           = table.Column<DateTime>(
                                          type: "timestamp with time zone",
                                          nullable: false,
                                          defaultValueSql: "timezone('utc', now())")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_NotificationPreferences", x => x.UserId);
            });

        // ── NotificationLogs ──────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "NotificationLogs",
            columns: table => new
            {
                Id           = table.Column<Guid>(type: "uuid", nullable: false),
                OrderId      = table.Column<Guid>(type: "uuid", nullable: true),
                UserId       = table.Column<Guid>(type: "uuid", nullable: true),
                EventType    = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Channel      = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                Recipient    = table.Column<string>(type: "character varying(320)", maxLength: 320, nullable: false),
                Status       = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                ErrorMessage = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                AttemptCount = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                NextRetryAt  = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt    = table.Column<DateTime>(
                                   type: "timestamp with time zone",
                                   nullable: false,
                                   defaultValueSql: "timezone('utc', now())"),
                SentAt       = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_NotificationLogs", x => x.Id);
            });

        // ── Indexes ───────────────────────────────────────────────────────────

        migrationBuilder.CreateIndex(
            name: "IX_NotificationLogs_OrderId",
            table: "NotificationLogs",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_NotificationLogs_UserId",
            table: "NotificationLogs",
            column: "UserId");

        // Partial index for the retry queue — only Failed rows with a scheduled retry
        migrationBuilder.CreateIndex(
            name: "IX_NotificationLogs_RetryQueue",
            table: "NotificationLogs",
            columns: new[] { "Status", "NextRetryAt" },
            filter: "\"Status\" = 'Failed' AND \"NextRetryAt\" IS NOT NULL");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "NotificationLogs");
        migrationBuilder.DropTable(name: "NotificationPreferences");
    }
}
