using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations;

/// <inheritdoc />
public partial class AddMod11ReturnRefundFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── Return tracking columns ───────────────────────────────────────────
        migrationBuilder.AddColumn<DateTime>(
            name: "ReturnRequestedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ReturnReason",
            table: "Orders",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "ReturnApprovedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ReturnApprovalNote",
            table: "Orders",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ReturnCourierName",
            table: "Orders",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ReturnTrackingId",
            table: "Orders",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "ReturnPickedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: true);

        // ── Refund tracking columns ───────────────────────────────────────────
        migrationBuilder.AddColumn<decimal>(
            name: "RefundAmount",
            table: "Orders",
            type: "numeric",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "RefundInitiatedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RefundTransactionId",
            table: "Orders",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "RefundCompletedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RefundNote",
            table: "Orders",
            type: "text",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "ReturnRequestedAt",  table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnReason",       table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnApprovedAt",   table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnApprovalNote", table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnCourierName",  table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnTrackingId",   table: "Orders");
        migrationBuilder.DropColumn(name: "ReturnPickedAt",     table: "Orders");
        migrationBuilder.DropColumn(name: "RefundAmount",       table: "Orders");
        migrationBuilder.DropColumn(name: "RefundInitiatedAt",  table: "Orders");
        migrationBuilder.DropColumn(name: "RefundTransactionId",table: "Orders");
        migrationBuilder.DropColumn(name: "RefundCompletedAt",  table: "Orders");
        migrationBuilder.DropColumn(name: "RefundNote",         table: "Orders");
    }
}
