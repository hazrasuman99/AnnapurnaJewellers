using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations;

/// <inheritdoc />
public partial class AddMod14Promotions : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── Coupons table ─────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "Coupons",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                Description = table.Column<string>(type: "text", nullable: true),
                Type = table.Column<int>(type: "integer", nullable: false),
                Value = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                MaxDiscountAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: true),
                MinOrderAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: false, defaultValue: 0m),
                MaxUses = table.Column<int>(type: "integer", nullable: true),
                MaxUsesPerUser = table.Column<int>(type: "integer", nullable: true),
                ValidFrom = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ValidUntil = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                ApplicableCategoryIdsJson = table.Column<string>(type: "text", nullable: true),
                ApplicableProductIdsJson = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(
                    type: "timestamp with time zone",
                    nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                CreatedBy = table.Column<string>(type: "text", nullable: false),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Coupons", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Coupons_Code",
            table: "Coupons",
            column: "Code",
            unique: true);

        // ── CouponUsages table ────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "CouponUsages",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CouponId = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                OrderId = table.Column<Guid>(type: "uuid", nullable: false),
                DiscountApplied = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                UsedAt = table.Column<DateTime>(
                    type: "timestamp with time zone",
                    nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CouponUsages", x => x.Id);
                table.ForeignKey(
                    name: "FK_CouponUsages_Coupons_CouponId",
                    column: x => x.CouponId,
                    principalTable: "Coupons",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_CouponUsages_CouponId",
            table: "CouponUsages",
            column: "CouponId");

        migrationBuilder.CreateIndex(
            name: "IX_CouponUsages_CouponId_UserId",
            table: "CouponUsages",
            columns: new[] { "CouponId", "UserId" });

        // ── CouponCode + CouponId on Orders ───────────────────────────────────
        migrationBuilder.AddColumn<Guid>(
            name: "CouponId",
            table: "Orders",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "CouponCode",
            table: "Orders",
            type: "text",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "CouponUsages");
        migrationBuilder.DropTable(name: "Coupons");
        migrationBuilder.DropColumn(name: "CouponId",   table: "Orders");
        migrationBuilder.DropColumn(name: "CouponCode", table: "Orders");
    }
}
