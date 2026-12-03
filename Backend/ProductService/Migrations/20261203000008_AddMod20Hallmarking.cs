using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations
{
    /// <inheritdoc />
    public partial class AddMod20Hallmarking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // ── New columns on ProductVariants ───────────────────────────────
            migrationBuilder.AddColumn<string>(
                name: "Sku",
                table: "ProductVariants",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsHallmarked",
                table: "ProductVariants",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            // ── HallmarkCertificates table ───────────────────────────────────
            migrationBuilder.CreateTable(
                name: "HallmarkCertificates",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    VariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Huid = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Purity = table.Column<string>(type: "text", nullable: false),
                    Karat = table.Column<string>(type: "text", nullable: false),
                    AhcName = table.Column<string>(type: "text", nullable: false),
                    AhcRegistrationNumber = table.Column<string>(type: "text", nullable: true),
                    HallmarkedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    GrossWeightGrams = table.Column<decimal>(type: "numeric(10,4)", precision: 10, scale: 4, nullable: false),
                    CertificateUrl = table.Column<string>(type: "text", nullable: true),
                    CertificateNumber = table.Column<string>(type: "text", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    VerificationNote = table.Column<string>(type: "text", nullable: true),
                    VerifiedBy = table.Column<string>(type: "text", nullable: true),
                    VerifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<string>(type: "text", nullable: false, defaultValue: "admin")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HallmarkCertificates", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HallmarkCertificates_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_HallmarkCertificates_Huid",
                table: "HallmarkCertificates",
                column: "Huid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HallmarkCertificates_VariantId",
                table: "HallmarkCertificates",
                column: "VariantId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "HallmarkCertificates");
            migrationBuilder.DropColumn(name: "Sku", table: "ProductVariants");
            migrationBuilder.DropColumn(name: "IsHallmarked", table: "ProductVariants");
        }
    }
}
