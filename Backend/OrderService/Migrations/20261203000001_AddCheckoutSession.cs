using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations
{
    /// <inheritdoc />
    public partial class AddCheckoutSession : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CheckoutSessions",
                columns: table => new
                {
                    Id              = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId          = table.Column<Guid>(type: "uuid", nullable: false),
                    ItemsJson       = table.Column<string>(type: "text", nullable: false, defaultValue: "[]"),
                    ShippingAddressId = table.Column<Guid>(type: "uuid", nullable: false),
                    BillingAddressId  = table.Column<Guid>(type: "uuid", nullable: false),
                    PaymentMethod   = table.Column<string>(type: "text", nullable: false, defaultValue: "UPI"),
                    SubTotal        = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    GstMetal        = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    GstMaking       = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    TotalGst        = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    GrandTotal      = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    CreatedAt       = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ExpiresAt       = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    IsUsed          = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    OrderId         = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CheckoutSessions", x => x.Id);
                });

            // Index for looking up by user (admin tooling + expiry cleanup)
            migrationBuilder.CreateIndex(
                name: "IX_CheckoutSessions_UserId",
                table: "CheckoutSessions",
                column: "UserId");

            // Index to quickly find live (unused, unexpired) sessions
            migrationBuilder.CreateIndex(
                name: "IX_CheckoutSessions_ExpiresAt",
                table: "CheckoutSessions",
                column: "ExpiresAt");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "CheckoutSessions");
        }
    }
}
