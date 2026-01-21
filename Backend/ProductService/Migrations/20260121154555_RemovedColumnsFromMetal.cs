using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations
{
    /// <inheritdoc />
    public partial class RemovedColumnsFromMetal : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Color",
                table: "Metals");

            migrationBuilder.DropColumn(
                name: "MetalCategory",
                table: "Metals");

            migrationBuilder.DropColumn(
                name: "PricePerGram",
                table: "Metals");

            migrationBuilder.DropColumn(
                name: "Purity",
                table: "Metals");

            migrationBuilder.AddColumn<Guid>(
                name: "MetalId1",
                table: "MetalPurities",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_MetalPurities_MetalId1",
                table: "MetalPurities",
                column: "MetalId1");

            migrationBuilder.AddForeignKey(
                name: "FK_MetalPurities_Metals_MetalId1",
                table: "MetalPurities",
                column: "MetalId1",
                principalTable: "Metals",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MetalPurities_Metals_MetalId1",
                table: "MetalPurities");

            migrationBuilder.DropIndex(
                name: "IX_MetalPurities_MetalId1",
                table: "MetalPurities");

            migrationBuilder.DropColumn(
                name: "MetalId1",
                table: "MetalPurities");

            migrationBuilder.AddColumn<string>(
                name: "Color",
                table: "Metals",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "MetalCategory",
                table: "Metals",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<decimal>(
                name: "PricePerGram",
                table: "Metals",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "Purity",
                table: "Metals",
                type: "text",
                nullable: false,
                defaultValue: "");
        }
    }
}
