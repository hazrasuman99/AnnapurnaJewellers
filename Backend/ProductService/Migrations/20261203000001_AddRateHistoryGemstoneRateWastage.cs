using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations
{
    /// <inheritdoc />
    public partial class AddRateHistoryGemstoneRateWastage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // ── RateHistories ────────────────────────────────────────────────
            migrationBuilder.CreateTable(
                name: "RateHistories",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MetalPurityId = table.Column<Guid>(type: "uuid", nullable: false),
                    PreviousRate = table.Column<decimal>(type: "numeric", nullable: true),
                    NewRate = table.Column<decimal>(type: "numeric", nullable: false),
                    ChangedBy = table.Column<string>(type: "text", nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RateHistories", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RateHistories_MetalPurities_MetalPurityId",
                        column: x => x.MetalPurityId,
                        principalTable: "MetalPurities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RateHistories_MetalPurityId_ChangedAt",
                table: "RateHistories",
                columns: new[] { "MetalPurityId", "ChangedAt" });

            // ── GemstoneRates ────────────────────────────────────────────────
            migrationBuilder.CreateTable(
                name: "GemstoneRates",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    GemstoneType = table.Column<string>(type: "text", nullable: false),
                    Quality = table.Column<string>(type: "text", nullable: false),
                    RatePerUnit = table.Column<decimal>(type: "numeric", nullable: false),
                    RateUnit = table.Column<string>(type: "text", nullable: false, defaultValue: "Ratti"),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GemstoneRates", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_GemstoneRates_GemstoneType_Quality",
                table: "GemstoneRates",
                columns: new[] { "GemstoneType", "Quality" },
                unique: true);

            // ── ProductVariants.WastagePercentage ─────────────────────────────
            migrationBuilder.AddColumn<decimal>(
                name: "WastagePercentage",
                table: "ProductVariants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "RateHistories");
            migrationBuilder.DropTable(name: "GemstoneRates");
            migrationBuilder.DropColumn(
                name: "WastagePercentage",
                table: "ProductVariants");
        }
    }
}
