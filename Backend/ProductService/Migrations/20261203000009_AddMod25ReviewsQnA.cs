using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProductService.Migrations;

/// <inheritdoc />
public partial class AddMod25ReviewsQnA : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── ReviewReplies ─────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "ReviewReplies",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ReviewId = table.Column<Guid>(type: "uuid", nullable: false),
                Body = table.Column<string>(type: "text", nullable: false),
                ReplierName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                RepliedBy = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ReviewReplies", x => x.Id);
                table.ForeignKey(
                    name: "FK_ReviewReplies_Reviews_ReviewId",
                    column: x => x.ReviewId,
                    principalTable: "Reviews",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ReviewReplies_ReviewId",
            table: "ReviewReplies",
            column: "ReviewId",
            unique: true);

        // ── ReviewReports ─────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "ReviewReports",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ReviewId = table.Column<Guid>(type: "uuid", nullable: false),
                ReportedByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                Reason = table.Column<int>(type: "integer", nullable: false),
                Details = table.Column<string>(type: "text", nullable: true),
                Resolved = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                ResolvedBy = table.Column<string>(type: "text", nullable: true),
                ResolvedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ReviewReports", x => x.Id);
                table.ForeignKey(
                    name: "FK_ReviewReports_Reviews_ReviewId",
                    column: x => x.ReviewId,
                    principalTable: "Reviews",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_ReviewReports_ReviewId", "ReviewReports", "ReviewId");
        migrationBuilder.CreateIndex(
            name: "IX_ReviewReports_ReviewId_UserId",
            table: "ReviewReports",
            columns: new[] { "ReviewId", "ReportedByUserId" },
            unique: true);

        // ── ProductQuestions ──────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "ProductQuestions",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ProductId = table.Column<Guid>(type: "uuid", nullable: false),
                AskedByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                AskerName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Body = table.Column<string>(type: "text", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ProductQuestions", x => x.Id);
                table.ForeignKey(
                    name: "FK_ProductQuestions_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_ProductQuestions_ProductId", "ProductQuestions", "ProductId");
        migrationBuilder.CreateIndex("IX_ProductQuestions_Status",    "ProductQuestions", "Status");

        // ── ProductAnswers ────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "ProductAnswers",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                QuestionId = table.Column<Guid>(type: "uuid", nullable: false),
                AnsweredByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                AnswererName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Body = table.Column<string>(type: "text", nullable: false),
                IsFromAdmin = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                HelpfulVotes = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ProductAnswers", x => x.Id);
                table.ForeignKey(
                    name: "FK_ProductAnswers_ProductQuestions_QuestionId",
                    column: x => x.QuestionId,
                    principalTable: "ProductQuestions",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_ProductAnswers_QuestionId", "ProductAnswers", "QuestionId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "ProductAnswers");
        migrationBuilder.DropTable(name: "ProductQuestions");
        migrationBuilder.DropTable(name: "ReviewReports");
        migrationBuilder.DropTable(name: "ReviewReplies");
    }
}
