using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CartService.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Carts",
                columns: table => new
                {
                    Id        = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId    = table.Column<Guid>(type: "uuid", nullable: true),
                    SessionId = table.Column<string>(type: "text", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Carts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CartItems",
                columns: table => new
                {
                    Id                 = table.Column<Guid>(type: "uuid", nullable: false),
                    CartId             = table.Column<Guid>(type: "uuid", nullable: false),
                    ProductVariantId   = table.Column<Guid>(type: "uuid", nullable: false),
                    ProductName        = table.Column<string>(type: "text", nullable: false),
                    PurityName         = table.Column<string>(type: "text", nullable: false),
                    ImageUrl           = table.Column<string>(type: "text", nullable: true),
                    Quantity           = table.Column<int>(type: "integer", nullable: false),
                    LockedPrice        = table.Column<decimal>(type: "numeric", nullable: false),
                    PriceLockExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    AddedAt            = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CartItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CartItems_Carts_CartId",
                        column: x => x.CartId,
                        principalTable: "Carts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Unique index: one cart per session (guest or user)
            migrationBuilder.CreateIndex(
                name: "IX_Carts_SessionId",
                table: "Carts",
                column: "SessionId",
                unique: true);

            // Partial unique index: one cart per logged-in user
            migrationBuilder.Sql(
                "CREATE UNIQUE INDEX \"IX_Carts_UserId\" ON \"Carts\" (\"UserId\") WHERE \"UserId\" IS NOT NULL;");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId",
                table: "CartItems",
                column: "CartId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP INDEX IF EXISTS \"IX_Carts_UserId\";");

            migrationBuilder.DropTable(name: "CartItems");
            migrationBuilder.DropTable(name: "Carts");
        }
    }
}
