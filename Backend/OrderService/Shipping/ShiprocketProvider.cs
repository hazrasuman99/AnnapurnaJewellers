using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using OrderService.Models;

namespace OrderService.Shipping;

/// <summary>
/// MOD-23: Shiprocket delivery aggregator (https://app.shiprocket.in/api).
///
/// Authentication: email/password → JWT token (valid ~24h), cached in memory.
/// Shiprocket auto-selects the best courier or you can pass a courier_id.
///
/// Configuration keys:
///   Shiprocket:Email        — account email
///   Shiprocket:Password     — account password
///   Shiprocket:ChannelId    — optional channel ID (default channel used if blank)
///   Shiprocket:PickupLocation — name of configured pickup address in Shiprocket
/// </summary>
public class ShiprocketProvider : IShippingProvider
{
    public string ProviderKey => "shiprocket";

    private readonly HttpClient  _http;
    private readonly IConfiguration _config;
    private readonly ILogger<ShiprocketProvider> _log;

    // Simple in-memory token cache
    private static string? _token;
    private static DateTime _tokenExpiry = DateTime.MinValue;
    private static readonly SemaphoreSlim _tokenLock = new(1, 1);

    private const string BaseUrl = "https://apiv2.shiprocket.in/v1/external/";

    public ShiprocketProvider(
        IHttpClientFactory           factory,
        IConfiguration               config,
        ILogger<ShiprocketProvider>  log)
    {
        _config = config;
        _log    = log;
        _http   = factory.CreateClient("Shiprocket");
        _http.BaseAddress = new Uri(BaseUrl);
        _http.Timeout     = TimeSpan.FromSeconds(30);
    }

    // ── Token management ───────────────────────────────────────────────────

    private async Task<string> GetTokenAsync()
    {
        if (_token != null && _tokenExpiry > DateTime.UtcNow.AddMinutes(5))
            return _token;

        await _tokenLock.WaitAsync();
        try
        {
            if (_token != null && _tokenExpiry > DateTime.UtcNow.AddMinutes(5))
                return _token;

            var email    = _config["Shiprocket:Email"]    ?? throw new InvalidOperationException("Shiprocket:Email not configured");
            var password = _config["Shiprocket:Password"] ?? throw new InvalidOperationException("Shiprocket:Password not configured");

            var body = JsonSerializer.Serialize(new { email, password });
            var resp = await _http.PostAsync("auth/login",
                new StringContent(body, Encoding.UTF8, "application/json"));

            resp.EnsureSuccessStatusCode();
            var json = await resp.Content.ReadAsStringAsync();
            using var doc = JsonDocument.Parse(json);
            _token       = doc.RootElement.GetProperty("token").GetString()
                           ?? throw new InvalidOperationException("Shiprocket login did not return token");
            _tokenExpiry = DateTime.UtcNow.AddHours(23); // tokens last ~24h
            return _token;
        }
        finally
        {
            _tokenLock.Release();
        }
    }

    private async Task<HttpRequestMessage> BuildAsync(HttpMethod method, string path, object? body = null)
    {
        var token = await GetTokenAsync();
        var req   = new HttpRequestMessage(method, path);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body is not null)
            req.Content = new StringContent(
                JsonSerializer.Serialize(body, _jsonOpts), Encoding.UTF8, "application/json");
        return req;
    }

    // ── IShippingProvider ──────────────────────────────────────────────────

    public async Task<CreateShipmentResult> CreateShipmentAsync(CreateShipmentRequest r)
    {
        var channelId       = _config["Shiprocket:ChannelId"];
        var pickupLocation  = _config["Shiprocket:PickupLocation"] ?? "Primary";

        // 1️⃣ Create order on Shiprocket
        var orderPayload = new
        {
            order_id              = r.OrderNumber,
            order_date            = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm"),
            pickup_location       = pickupLocation,
            channel_id            = channelId,
            billing_customer_name = r.CustomerName,
            billing_address       = r.AddressLine1,
            billing_address_2     = r.AddressLine2,
            billing_city          = r.City,
            billing_state         = r.State,
            billing_pincode       = r.PostalCode,
            billing_country       = r.Country,
            billing_email         = r.CustomerEmail,
            billing_phone         = r.CustomerPhone,
            shipping_is_billing   = true,
            order_items           = new[]
            {
                new
                {
                    name       = "Jewellery Order " + r.OrderNumber,
                    sku        = r.OrderNumber,
                    units      = 1,
                    selling_price = (double)r.DeclaredValue,
                    discount   = 0,
                    tax        = 0
                }
            },
            payment_method        = r.PaymentMethod == "cod" ? "COD" : "Prepaid",
            shipping_charges      = 0,
            giftwrap_charges      = 0,
            transaction_charges   = 0,
            total_discount        = 0,
            sub_total             = (double)r.DeclaredValue,
            length                = (double)r.LengthCm,
            breadth               = (double)r.WidthCm,
            height                = (double)r.HeightCm,
            weight                = (double)r.WeightKg,
        };

        var createReq  = await BuildAsync(HttpMethod.Post, "orders/create/adhoc", orderPayload);
        var createResp = await _http.SendAsync(createReq);
        var createBody = await createResp.Content.ReadAsStringAsync();

        if (!createResp.IsSuccessStatusCode)
            throw new ShippingProviderException($"Shiprocket create order failed {(int)createResp.StatusCode}: {createBody}");

        using var createDoc    = JsonDocument.Parse(createBody);
        var root               = createDoc.RootElement;
        var providerShipmentId = root.TryGetProperty("order_id", out var oId) ? oId.GetRawText().Trim('"') : "";
        var shipmentId         = root.TryGetProperty("shipment_id", out var sId) ? sId.GetRawText().Trim('"') : "";

        // 2️⃣ Request AWB assignment
        string? awbCode     = null;
        string? courierName = null;
        string? courierCode = null;
        decimal? freight    = null;
        DateTime? edd       = null;
        string? labelUrl    = null;
        string? trackingUrl = null;

        if (!string.IsNullOrEmpty(shipmentId))
        {
            var awbPayload = new { shipment_id = shipmentId };
            var awbReq  = await BuildAsync(HttpMethod.Post, "courier/assign/awb", awbPayload);
            var awbResp = await _http.SendAsync(awbReq);
            var awbBody = await awbResp.Content.ReadAsStringAsync();

            if (awbResp.IsSuccessStatusCode)
            {
                using var awbDoc = JsonDocument.Parse(awbBody);
                var resp = awbDoc.RootElement;

                if (resp.TryGetProperty("response", out var awbResp2))
                {
                    awbCode     = awbResp2.TryGetProperty("data", out var d) &&
                                  d.TryGetProperty("awb_code", out var a) ? a.GetString() : null;
                    courierName = awbResp2.TryGetProperty("data", out var d2) &&
                                  d2.TryGetProperty("courier_name", out var cn) ? cn.GetString() : null;
                }
            }
            else
            {
                _log.LogWarning("[Shiprocket] AWB assignment failed: {Body}", awbBody);
            }

            // 3️⃣ Request pickup
            var pickupPayload = new { shipment_id = new[] { shipmentId } };
            var pickupReq = await BuildAsync(HttpMethod.Post, "courier/generate/pickup", pickupPayload);
            await _http.SendAsync(pickupReq); // fire-and-forget; failures logged via webhook

            // 4️⃣ Label URL
            if (awbCode is not null)
            {
                var labelReq = await BuildAsync(HttpMethod.Post, "courier/generate/label",
                    new { shipment_id = new[] { shipmentId } });
                var labelResp = await _http.SendAsync(labelReq);
                if (labelResp.IsSuccessStatusCode)
                {
                    var labelBody = await labelResp.Content.ReadAsStringAsync();
                    using var labelDoc = JsonDocument.Parse(labelBody);
                    if (labelDoc.RootElement.TryGetProperty("label_url", out var lu))
                        labelUrl = lu.GetString();
                }
                trackingUrl = $"https://shiprocket.co/tracking/{awbCode}";
            }
        }

        return new CreateShipmentResult(
            ProviderShipmentId: providerShipmentId,
            AwbCode:            awbCode,
            CourierName:        courierName,
            CourierCode:        courierCode,
            TrackingUrl:        trackingUrl,
            LabelUrl:           labelUrl,
            FreightAmount:      freight,
            ExpectedDeliveryDate: edd
        );
    }

    public async Task<IReadOnlyList<TrackingEvent>> TrackAsync(string awbCode)
    {
        var req  = await BuildAsync(HttpMethod.Get, $"courier/track/awb/{awbCode}");
        var resp = await _http.SendAsync(req);
        var body = await resp.Content.ReadAsStringAsync();

        if (!resp.IsSuccessStatusCode)
        {
            _log.LogWarning("[Shiprocket] Track failed for AWB {Awb}: {Body}", awbCode, body);
            return Array.Empty<TrackingEvent>();
        }

        using var doc   = JsonDocument.Parse(body);
        var events      = new List<TrackingEvent>();

        // Shiprocket returns: { "tracking_data": { "shipment_track_activities": [...] } }
        if (!doc.RootElement.TryGetProperty("tracking_data", out var td)) return events;
        if (!td.TryGetProperty("shipment_track_activities", out var acts)) return events;

        foreach (var act in acts.EnumerateArray())
        {
            var location    = act.TryGetProperty("location", out var loc) ? loc.GetString() ?? "" : "";
            var description = act.TryGetProperty("activity", out var desc) ? desc.GetString() ?? "" : "";
            var dateStr     = act.TryGetProperty("date", out var ds) ? ds.GetString() ?? "" : "";
            DateTime.TryParse(dateStr, out var occurredAt);

            var status = MapStatus(act.TryGetProperty("sr-status", out var sr) ? sr.GetString() ?? "" : "");

            events.Add(new TrackingEvent(location, description, status, occurredAt));
        }

        return events;
    }

    public async Task CancelAsync(string providerShipmentId)
    {
        var req  = await BuildAsync(HttpMethod.Post, "orders/cancel",
            new { ids = new[] { providerShipmentId } });
        var resp = await _http.SendAsync(req);
        if (!resp.IsSuccessStatusCode)
        {
            var body = await resp.Content.ReadAsStringAsync();
            throw new ShippingProviderException($"Shiprocket cancel failed: {body}");
        }
    }

    public async Task<string?> GetLabelUrlAsync(string awbCode)
    {
        // Fetch current shipment ID for AWB then re-generate label
        var req  = await BuildAsync(HttpMethod.Get, $"courier/track/awb/{awbCode}");
        var resp = await _http.SendAsync(req);
        if (!resp.IsSuccessStatusCode) return null;

        var body = await resp.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        if (!doc.RootElement.TryGetProperty("tracking_data", out var td)) return null;
        if (!td.TryGetProperty("shipment_id", out var sid)) return null;

        var labelReq = await BuildAsync(HttpMethod.Post, "courier/generate/label",
            new { shipment_id = new[] { sid.GetRawText().Trim('"') } });
        var labelResp = await _http.SendAsync(labelReq);
        if (!labelResp.IsSuccessStatusCode) return null;

        var labelBody = await labelResp.Content.ReadAsStringAsync();
        using var labelDoc = JsonDocument.Parse(labelBody);
        return labelDoc.RootElement.TryGetProperty("label_url", out var lu) ? lu.GetString() : null;
    }

    public async Task<CreateShipmentResult> CreateReturnShipmentAsync(CreateShipmentRequest r)
    {
        // Shiprocket return: POST /orders/create/return
        var payload = new
        {
            order_id              = r.OrderNumber + "-RET",
            order_date            = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm"),
            channel_id            = _config["Shiprocket:ChannelId"],
            pickup_customer_name  = r.CustomerName,
            pickup_address        = r.AddressLine1,
            pickup_address_2      = r.AddressLine2,
            pickup_city           = r.City,
            pickup_state          = r.State,
            pickup_pincode        = r.PostalCode,
            pickup_country        = r.Country,
            pickup_email          = r.CustomerEmail,
            pickup_phone          = r.CustomerPhone,
            shipping_customer_name= "Annapurna Jewellers",
            shipping_address      = _config["Shiprocket:WarehouseAddress"] ?? "",
            shipping_city         = _config["Shiprocket:WarehouseCity"] ?? "",
            shipping_country      = "India",
            shipping_pincode      = _config["Shiprocket:WarehousePincode"] ?? "",
            shipping_state        = _config["Shiprocket:WarehouseState"] ?? "Maharashtra",
            shipping_email        = "logistics@annapurnajewellers.com",
            shipping_phone        = _config["Shiprocket:WarehousePhone"] ?? "",
            order_items           = new[]
            {
                new { name = "Return: " + r.OrderNumber, sku = r.OrderNumber, units = 1,
                      selling_price = (double)r.DeclaredValue }
            },
            payment_method        = "Prepaid",
            sub_total             = (double)r.DeclaredValue,
            length                = (double)r.LengthCm,
            breadth               = (double)r.WidthCm,
            height                = (double)r.HeightCm,
            weight                = (double)r.WeightKg,
        };

        var req  = await BuildAsync(HttpMethod.Post, "orders/create/return", payload);
        var resp = await _http.SendAsync(req);
        var body = await resp.Content.ReadAsStringAsync();

        if (!resp.IsSuccessStatusCode)
            throw new ShippingProviderException($"Shiprocket return shipment failed: {body}");

        using var doc    = JsonDocument.Parse(body);
        var id = doc.RootElement.TryGetProperty("order_id", out var oid) ? oid.GetRawText().Trim('"') : "";

        return new CreateShipmentResult(id, null, null, null, null, null, null, null);
    }

    // ── Helpers ────────────────────────────────────────────────────────────

    private static ShipmentStatus MapStatus(string srStatus) => srStatus switch
    {
        "6"  => ShipmentStatus.PickedUp,
        "7"  => ShipmentStatus.InTransit,
        "8"  => ShipmentStatus.OutForDelivery,
        "9"  => ShipmentStatus.DeliveryAttempted,
        "10" => ShipmentStatus.Delivered,
        "11" => ShipmentStatus.Cancelled,
        "12" => ShipmentStatus.Rto,
        "13" => ShipmentStatus.RtoDelivered,
        "14" => ShipmentStatus.Lost,
        _    => ShipmentStatus.InTransit,
    };

    private static readonly JsonSerializerOptions _jsonOpts = new()
    {
        PropertyNamingPolicy        = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition      = JsonIgnoreCondition.WhenWritingNull,
    };
}

public class ShippingProviderException(string message) : Exception(message) { }
