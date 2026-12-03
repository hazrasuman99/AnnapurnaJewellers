using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations
{
    /// <inheritdoc />
    public partial class AddProductStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Status: stored as int, default 0 = Draft
            // All existing products become DRAFT so admin must explicitly publish them
            migrationBuilder.AddColumn<int>(
                name: "Status",
                table: "Products",
                type: "integer",
                nullable: false,
                defaultValue: 0);  // ProductStatus.Draft

            // PublishAt: optional scheduled auto-publish date
            migrationBuilder.AddColumn<DateTime>(
                name: "PublishAt",
                table: "Products",
                type: "timestamp with time zone",
                nullable: true);

            // Index to quickly query shop-visible products
            migrationBuilder.CreateIndex(
                name: "IX_Products_Status",
                table: "Products",
                column: "Status");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_Products_Status", table: "Products");
            migrationBuilder.DropColumn(name: "Status", table: "Products");
            migrationBuilder.DropColumn(name: "PublishAt", table: "Products");
        }
    }
}
