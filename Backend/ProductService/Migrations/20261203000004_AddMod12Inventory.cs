using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations;

/// <inheritdoc />
public partial class AddMod12Inventory : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── Stock columns on ProductVariants ─────────────────────────────────
        migrationBuilder.AddColumn<int>(
            name: "StockQuantity",
            table: "ProductVariants",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<int>(
            name: "ReservedQuantity",
            table: "ProductVariants",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<int>(
            name: "LowStockThreshold",
            table: "ProductVariants",
            type: "integer",
            nullable: false,
            defaultValue: 2);

        migrationBuilder.AddColumn<bool>(
            name: "IsMadeToOrder",
            table: "ProductVariants",
            type: "boolean",
            nullable: false,
            defaultValue: false);

        // ── StockMovementLogs table ───────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "StockMovementLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                VariantId = table.Column<Guid>(type: "uuid", nullable: false),
                MovementType = table.Column<int>(type: "integer", nullable: false),
                Quantity = table.Column<int>(type: "integer", nullable: false),
                OrderId = table.Column<Guid>(type: "uuid", nullable: true),
                Note = table.Column<string>(type: "text", nullable: true),
                CreatedBy = table.Column<string>(type: "text", nullable: false),
                CreatedAt = table.Column<DateTime>(
                    type: "timestamp with time zone",
                    nullable: false,
                    defaultValueSql: "timezone('utc', now())")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_StockMovementLogs", x => x.Id);
                table.ForeignKey(
                    name: "FK_StockMovementLogs_ProductVariants_VariantId",
                    column: x => x.VariantId,
                    principalTable: "ProductVariants",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_StockMovementLogs_VariantId",
            table: "StockMovementLogs",
            column: "VariantId");

        migrationBuilder.CreateIndex(
            name: "IX_StockMovementLogs_VariantId_CreatedAt",
            table: "StockMovementLogs",
            columns: new[] { "VariantId", "CreatedAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "StockMovementLogs");

        migrationBuilder.DropColumn(name: "StockQuantity",    table: "ProductVariants");
        migrationBuilder.DropColumn(name: "ReservedQuantity", table: "ProductVariants");
        migrationBuilder.DropColumn(name: "LowStockThreshold", table: "ProductVariants");
        migrationBuilder.DropColumn(name: "IsMadeToOrder",    table: "ProductVariants");
    }
}
