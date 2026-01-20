using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations
{
    /// <inheritdoc />
    public partial class UpdatedTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ProductVariants_Metals_MetalId",
                table: "ProductVariants");

            migrationBuilder.DropColumn(
                name: "MakingChargeType",
                table: "ProductVariants");

            migrationBuilder.RenameColumn(
                name: "MetalId",
                table: "ProductVariants",
                newName: "MetalPurityId");

            migrationBuilder.RenameIndex(
                name: "IX_ProductVariants_MetalId",
                table: "ProductVariants",
                newName: "IX_ProductVariants_MetalPurityId");

            migrationBuilder.AddColumn<decimal>(
                name: "FinalPrice",
                table: "ProductVariants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "WeightInGrams",
                table: "ProductVariants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.CreateTable(
                name: "MetalPurities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MetalId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    PurityFactor = table.Column<decimal>(type: "numeric", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MetalPurities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MetalPurities_Metals_MetalId",
                        column: x => x.MetalId,
                        principalTable: "Metals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MarketRates",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MetalPurityId = table.Column<Guid>(type: "uuid", nullable: false),
                    PricePerGram = table.Column<decimal>(type: "numeric", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MarketRates", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MarketRates_MetalPurities_MetalPurityId",
                        column: x => x.MetalPurityId,
                        principalTable: "MetalPurities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MarketRates_MetalPurityId",
                table: "MarketRates",
                column: "MetalPurityId");

            migrationBuilder.CreateIndex(
                name: "IX_MetalPurities_MetalId",
                table: "MetalPurities",
                column: "MetalId");

            migrationBuilder.AddForeignKey(
                name: "FK_ProductVariants_MetalPurities_MetalPurityId",
                table: "ProductVariants",
                column: "MetalPurityId",
                principalTable: "MetalPurities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ProductVariants_MetalPurities_MetalPurityId",
                table: "ProductVariants");

            migrationBuilder.DropTable(
                name: "MarketRates");

            migrationBuilder.DropTable(
                name: "MetalPurities");

            migrationBuilder.DropColumn(
                name: "FinalPrice",
                table: "ProductVariants");

            migrationBuilder.DropColumn(
                name: "WeightInGrams",
                table: "ProductVariants");

            migrationBuilder.RenameColumn(
                name: "MetalPurityId",
                table: "ProductVariants",
                newName: "MetalId");

            migrationBuilder.RenameIndex(
                name: "IX_ProductVariants_MetalPurityId",
                table: "ProductVariants",
                newName: "IX_ProductVariants_MetalId");

            migrationBuilder.AddColumn<string>(
                name: "MakingChargeType",
                table: "ProductVariants",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddForeignKey(
                name: "FK_ProductVariants_Metals_MetalId",
                table: "ProductVariants",
                column: "MetalId",
                principalTable: "Metals",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
