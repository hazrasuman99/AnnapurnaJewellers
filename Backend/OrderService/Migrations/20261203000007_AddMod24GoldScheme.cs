using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations;

/// <inheritdoc />
public partial class AddMod24GoldScheme : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── GoldSchemes ───────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "GoldSchemes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                SchemeNumber = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                CustomerName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                CustomerEmail = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                CustomerPhone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                MonthlyAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                DurationMonths = table.Column<int>(type: "integer", nullable: false, defaultValue: 11),
                BonusMonths = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                DueDayOfMonth = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                StartDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ExpectedEndDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                TotalPaid = table.Column<decimal>(type: "numeric(18,2)", nullable: false, defaultValue: 0m),
                BonusAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: false, defaultValue: 0m),
                RedeemableAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: false, defaultValue: 0m),
                Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                CancellationReason = table.Column<string>(type: "text", nullable: true),
                CancelledAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CancelledBy = table.Column<string>(type: "text", nullable: true),
                MaturedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                InternalNotes = table.Column<string>(type: "text", nullable: true),
                AssignedTo = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_GoldSchemes", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_GoldSchemes_SchemeNumber",
            table: "GoldSchemes",
            column: "SchemeNumber",
            unique: true);
        migrationBuilder.CreateIndex("IX_GoldSchemes_UserId",  "GoldSchemes", "UserId");
        migrationBuilder.CreateIndex("IX_GoldSchemes_Status",  "GoldSchemes", "Status");

        // ── GoldSchemeInstalments ─────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "GoldSchemeInstalments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                GoldSchemeId = table.Column<Guid>(type: "uuid", nullable: false),
                InstalmentNumber = table.Column<int>(type: "integer", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                DueDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                PaidAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                PaymentReference = table.Column<string>(type: "text", nullable: true),
                PaymentMode = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                Notes = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_GoldSchemeInstalments", x => x.Id);
                table.ForeignKey(
                    name: "FK_GoldSchemeInstalments_GoldSchemes_GoldSchemeId",
                    column: x => x.GoldSchemeId,
                    principalTable: "GoldSchemes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_GoldSchemeInstalments_GoldSchemeId", "GoldSchemeInstalments", "GoldSchemeId");
        migrationBuilder.CreateIndex("IX_GoldSchemeInstalments_DueDate",       "GoldSchemeInstalments", "DueDate");
        migrationBuilder.CreateIndex(
            name: "IX_GoldSchemeInstalments_GoldSchemeId_Number",
            table: "GoldSchemeInstalments",
            columns: new[] { "GoldSchemeId", "InstalmentNumber" },
            unique: true);

        // ── GoldSchemeRedemptions ─────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "GoldSchemeRedemptions",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                GoldSchemeId = table.Column<Guid>(type: "uuid", nullable: false),
                OrderId = table.Column<Guid>(type: "uuid", nullable: true),
                AmountRedeemed = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                Notes = table.Column<string>(type: "text", nullable: true),
                RedeemedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                RedeemedBy = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_GoldSchemeRedemptions", x => x.Id);
                table.ForeignKey(
                    name: "FK_GoldSchemeRedemptions_GoldSchemes_GoldSchemeId",
                    column: x => x.GoldSchemeId,
                    principalTable: "GoldSchemes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_GoldSchemeRedemptions_GoldSchemeId",
            table: "GoldSchemeRedemptions",
            column: "GoldSchemeId",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "GoldSchemeRedemptions");
        migrationBuilder.DropTable(name: "GoldSchemeInstalments");
        migrationBuilder.DropTable(name: "GoldSchemes");
    }
}
