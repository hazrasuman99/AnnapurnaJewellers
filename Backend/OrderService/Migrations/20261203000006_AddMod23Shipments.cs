using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrderService.Migrations;

/// <inheritdoc />
public partial class AddMod23Shipments : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── Shipments ─────────────────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "Shipments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                OrderId = table.Column<Guid>(type: "uuid", nullable: false),
                Provider = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                ProviderShipmentId = table.Column<string>(type: "text", nullable: true),
                AwbCode = table.Column<string>(type: "text", nullable: true),
                CourierName = table.Column<string>(type: "text", nullable: true),
                CourierCode = table.Column<string>(type: "text", nullable: true),
                Type = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                ProviderStatus = table.Column<string>(type: "text", nullable: true),
                TrackingUrl = table.Column<string>(type: "text", nullable: true),
                LabelUrl = table.Column<string>(type: "text", nullable: true),
                ManifestUrl = table.Column<string>(type: "text", nullable: true),
                ChargedWeight = table.Column<decimal>(type: "numeric(10,3)", nullable: true),
                FreightAmount = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                ExpectedDeliveryDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
                PickedUpAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                DeliveredAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                AttemptedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ReturnedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Shipments", x => x.Id);
                table.ForeignKey(
                    name: "FK_Shipments_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_Shipments_OrderId",          "Shipments", "OrderId");
        migrationBuilder.CreateIndex("IX_Shipments_AwbCode",          "Shipments", "AwbCode");
        migrationBuilder.CreateIndex("IX_Shipments_ProviderShipmentId","Shipments", "ProviderShipmentId");

        // ── ShipmentTrackingEvents ────────────────────────────────────────────
        migrationBuilder.CreateTable(
            name: "ShipmentTrackingEvents",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ShipmentId = table.Column<Guid>(type: "uuid", nullable: false),
                Location = table.Column<string>(type: "text", nullable: false),
                Description = table.Column<string>(type: "text", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false),
                OccurredAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ReceivedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false,
                    defaultValueSql: "timezone('utc', now())"),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ShipmentTrackingEvents", x => x.Id);
                table.ForeignKey(
                    name: "FK_ShipmentTrackingEvents_Shipments_ShipmentId",
                    column: x => x.ShipmentId,
                    principalTable: "Shipments",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_ShipmentTrackingEvents_ShipmentId", "ShipmentTrackingEvents", "ShipmentId");
        migrationBuilder.CreateIndex(
            name: "IX_ShipmentTrackingEvents_ShipmentId_OccurredAt",
            table: "ShipmentTrackingEvents",
            columns: new[] { "ShipmentId", "OccurredAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "ShipmentTrackingEvents");
        migrationBuilder.DropTable(name: "Shipments");
    }
}
