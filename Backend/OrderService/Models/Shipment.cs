namespace OrderService.Models;

/// <summary>
/// MOD-23: Shipment created with a delivery partner (Shiprocket / Delhivery / BlueDart).
///
/// One Order → One forward Shipment (and optionally one return Shipment).
/// Tracking events are stored in ShipmentTrackingEvent for the timeline widget.
/// </summary>
public class Shipment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    // ── Provider details ──────────────────────────────────────────────────────
    /// <summary>Routing key: "shiprocket" | "delhivery" | "bluedart" | "manual"</summary>
    public string Provider { get; set; } = string.Empty;

    /// <summary>Provider's internal shipment / order ID.</summary>
    public string? ProviderShipmentId { get; set; }

    /// <summary>AWB number assigned by the courier (may arrive after creation).</summary>
    public string? AwbCode { get; set; }

    /// <summary>Courier company assigned by the aggregator (e.g. "Blue Dart", "Delhivery").</summary>
    public string? CourierName { get; set; }

    /// <summary>Courier company code used by the provider API.</summary>
    public string? CourierCode { get; set; }

    // ── Shipment type ─────────────────────────────────────────────────────────
    public ShipmentType Type { get; set; } = ShipmentType.Forward;

    // ── Status mirror ─────────────────────────────────────────────────────────
    /// <summary>Normalised status kept in sync with provider webhooks.</summary>
    public ShipmentStatus Status { get; set; } = ShipmentStatus.Pending;

    /// <summary>Raw status string from provider (preserved for debugging).</summary>
    public string? ProviderStatus { get; set; }

    // ── Logistics details ─────────────────────────────────────────────────────
    public string? TrackingUrl { get; set; }
    public string? LabelUrl    { get; set; }   // PDF label URL from provider
    public string? ManifestUrl { get; set; }

    public decimal? ChargedWeight { get; set; }  // grams or kg, as returned
    public decimal? FreightAmount { get; set; }  // INR shipping charge

    public DateTime? ExpectedDeliveryDate { get; set; }

    // ── Timestamps ────────────────────────────────────────────────────────────
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PickedUpAt   { get; set; }
    public DateTime? DeliveredAt  { get; set; }
    public DateTime? AttemptedAt  { get; set; }  // Delivery attempted but failed
    public DateTime? ReturnedAt   { get; set; }  // RTO completed

    public ICollection<ShipmentTrackingEvent> TrackingEvents { get; set; }
        = new List<ShipmentTrackingEvent>();
}

public enum ShipmentType
{
    Forward = 0,
    Return  = 1,
}

public enum ShipmentStatus
{
    Pending          = 0,   // Created in our system; not yet pushed to provider
    Booked           = 1,   // Provider accepted the shipment
    AwbAssigned      = 2,   // AWB code available
    ReadyToShip      = 3,   // Packed, label printed, awaiting pickup
    PickedUp         = 4,   // Courier picked up from warehouse
    InTransit        = 5,
    OutForDelivery   = 6,
    DeliveryAttempted= 7,   // Courier tried but customer absent
    Delivered        = 8,
    Rto              = 9,   // Return-to-origin triggered
    RtoDelivered     = 10,  // Returned to warehouse
    Cancelled        = 11,
    Lost             = 12,
}

/// <summary>MOD-23: Individual tracking scan event from provider webhook / poll.</summary>
public class ShipmentTrackingEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ShipmentId { get; set; }
    public Shipment Shipment { get; set; } = null!;

    public string Location    { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ShipmentStatus Status { get; set; }

    /// <summary>When the scan actually happened (provider time).</summary>
    public DateTime OccurredAt { get; set; }

    /// <summary>When we received this event from the provider.</summary>
    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
}
