using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations;

/// <inheritdoc />
public partial class AddMod21CustomOrders : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── CustomOrderRequests ───────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "CustomOrderRequests",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                RequestNumber = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                CustomerName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                CustomerEmail = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                CustomerPhone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                JewelleryType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                MetalPreference = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                StonePreference = table.Column<string>(type: "text", nullable: true),
                ApproxWeightGrams = table.Column<decimal>(type: "numeric(10,4)", nullable: true),
                DesignDescription = table.Column<string>(type: "text", nullable: true),
                ReferenceImagesJson = table.Column<string>(type: "text", nullable: true),
                BudgetRange = table.Column<string>(type: "text", nullable: true),
                OccasionNote = table.Column<string>(type: "text", nullable: true),
                RequiredByDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                QuotedAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: true),
                AdvanceAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: true),
                BalanceAmount = table.Column<decimal>(type: "numeric(18,2)", nullable: true),
                QuoteNotes = table.Column<string>(type: "text", nullable: true),
                QuotedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                QuoteValidUntil = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                QuotedBy = table.Column<string>(type: "text", nullable: true),
                QuoteRespondedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                QuoteRejectionReason = table.Column<string>(type: "text", nullable: true),
                ProductionStartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                EstimatedCompletionDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ProductionNotes = table.Column<string>(type: "text", nullable: true),
                WipPhotosJson = table.Column<string>(type: "text", nullable: true),
                ReadyAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CustomerApprovedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CustomerApprovalNote = table.Column<string>(type: "text", nullable: true),
                FulfilledOrderId = table.Column<Guid>(type: "uuid", nullable: true),
                FulfilledAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CancellationReason = table.Column<string>(type: "text", nullable: true),
                CancelledAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CancelledBy = table.Column<string>(type: "text", nullable: true),
                AssignedTo = table.Column<string>(type: "text", nullable: true),
                InternalNotes = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CustomOrderRequests", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_CustomOrderRequests_RequestNumber",
            table: "CustomOrderRequests",
            column: "RequestNumber",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_CustomOrderRequests_UserId",
            table: "CustomOrderRequests",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_CustomOrderRequests_Status",
            table: "CustomOrderRequests",
            column: "Status");

        // ── CustomOrderMessages ───────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "CustomOrderMessages",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CustomOrderRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                Sender = table.Column<int>(type: "integer", nullable: false),
                SenderName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Body = table.Column<string>(type: "text", nullable: false),
                AttachmentsJson = table.Column<string>(type: "text", nullable: true),
                SentAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CustomOrderMessages", x => x.Id);
                table.ForeignKey(
                    name: "FK_CustomOrderMessages_CustomOrderRequests_CustomOrderRequestId",
                    column: x => x.CustomOrderRequestId,
                    principalTable: "CustomOrderRequests",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_CustomOrderMessages_CustomOrderRequestId",
            table: "CustomOrderMessages",
            column: "CustomOrderRequestId");

        // ── CustomOrderStatusHistories ────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "CustomOrderStatusHistories",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CustomOrderRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                FromStatus = table.Column<int>(type: "integer", nullable: false),
                ToStatus = table.Column<int>(type: "integer", nullable: false),
                Note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                ChangedBy = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                ChangedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CustomOrderStatusHistories", x => x.Id);
                table.ForeignKey(
                    name: "FK_CustomOrderStatusHistories_CustomOrderRequests_CustomOrderRequestId",
                    column: x => x.CustomOrderRequestId,
                    principalTable: "CustomOrderRequests",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_CustomOrderStatusHistories_CustomOrderRequestId",
            table: "CustomOrderStatusHistories",
            column: "CustomOrderRequestId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "CustomOrderStatusHistories");
        migrationBuilder.DropTable(name: "CustomOrderMessages");
        migrationBuilder.DropTable(name: "CustomOrderRequests");
    }
}
