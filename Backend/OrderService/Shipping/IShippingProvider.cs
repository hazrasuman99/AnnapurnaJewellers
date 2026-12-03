using OrderService.Models;

namespace OrderService.Shipping;

/// <summary>
/// MOD-23: Abstraction over delivery aggregators (Shiprocket, Delhivery, BlueDart).
/// </summary>
public interface IShippingProvider
{
    /// <summary>Routing key stored on Shipment.Provider.</summary>
    string ProviderKey { get; }

    /// <summary>
    /// Create a forward shipment with the provider and return the
    /// provider-assigned shipment ID and (if immediately available) AWB code.
    /// </summary>
    Task<CreateShipmentResult> CreateShipmentAsync(CreateShipmentRequest request);

    /// <summary>Fetch the latest tracking events for a shipment by AWB code.</summary>
    Task<IReadOnlyList<TrackingEvent>> TrackAsync(string awbCode);

    /// <summary>Cancel a shipment before it is picked up.</summary>
    Task CancelAsync(string providerShipmentId);

    /// <summary>Get a PDF label URL for the shipment.</summary>
    Task<string?> GetLabelUrlAsync(string awbCode);

    /// <summary>Book a return/reverse pickup for a delivered shipment.</summary>
    Task<CreateShipmentResult> CreateReturnShipmentAsync(CreateShipmentRequest request);
}

// ── Request / result DTOs ──────────────────────────────────────────────────

public record CreateShipmentRequest(
    string  OrderNumber,
    string  CustomerName,
    string  CustomerPhone,
    string  CustomerEmail,
    // Shipping address
    string  AddressLine1,
    string? AddressLine2,
    string  City,
    string  State,
    string  PostalCode,
    string  Country,
    // Package
    decimal WeightKg,
    decimal LengthCm,
    decimal WidthCm,
    decimal HeightCm,
    decimal DeclaredValue,
    string  PaymentMethod,  // "prepaid" | "cod"
    bool    IsFragile = false
);

public record CreateShipmentResult(
    string  ProviderShipmentId,
    string? AwbCode,
    string? CourierName,
    string? CourierCode,
    string? TrackingUrl,
    string? LabelUrl,
    decimal? FreightAmount,
    DateTime? ExpectedDeliveryDate
);

public record TrackingEvent(
    string        Location,
    string        Description,
    ShipmentStatus Status,
    DateTime       OccurredAt
);
