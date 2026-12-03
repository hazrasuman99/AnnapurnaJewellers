using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace NotificationService.Channels;

/// <summary>
/// MOD-22: Production WhatsApp Business Cloud API channel (Meta Graph API v20).
///
/// Configuration keys expected in appsettings / environment:
///   WhatsApp:PhoneNumberId   — the WABA sender phone-number ID
///   WhatsApp:AccessToken     — permanent system-user access token
///   WhatsApp:ApiVersion      — optional, defaults to v20.0
///
/// Throws <see cref="WhatsAppApiException"/> on non-2xx responses so the
/// caller (NotificationDispatcher) can log and trigger fallback / retry.
/// </summary>
public class MetaWhatsAppChannel : IWhatsAppChannel
{
    private readonly HttpClient           _http;
    private readonly string               _phoneNumberId;
    private readonly ILogger<MetaWhatsAppChannel> _log;

    // Meta Graph API base
    private const string ApiBase = "https://graph.facebook.com";

    public MetaWhatsAppChannel(
        IHttpClientFactory            factory,
        IConfiguration                config,
        ILogger<MetaWhatsAppChannel>  log)
    {
        _log = log;

        var token         = config["WhatsApp:AccessToken"]   ?? throw new InvalidOperationException("WhatsApp:AccessToken not configured");
        _phoneNumberId    = config["WhatsApp:PhoneNumberId"] ?? throw new InvalidOperationException("WhatsApp:PhoneNumberId not configured");
        var apiVersion    = config["WhatsApp:ApiVersion"]    ?? "v20.0";

        _http = factory.CreateClient("MetaWhatsApp");
        _http.BaseAddress = new Uri($"{ApiBase}/{apiVersion}/");
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        _http.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        _http.Timeout = TimeSpan.FromSeconds(15);
    }

    /// <inheritdoc />
    public async Task SendTemplateAsync(
        string               phoneE164,
        string               templateName,
        IReadOnlyList<string> parameters)
    {
        // Strip leading '+' — Meta expects digits only for the 'to' field
        var recipientNumber = phoneE164.TrimStart('+');

        // Build component array — all params are body text components
        var components = parameters.Count > 0
            ? new object[]
              {
                  new
                  {
                      type       = "body",
                      parameters = parameters.Select(p => new { type = "text", text = p }).ToArray()
                  }
              }
            : Array.Empty<object>();

        var payload = new
        {
            messaging_product = "whatsapp",
            recipient_type    = "individual",
            to                = recipientNumber,
            type              = "template",
            template          = new
            {
                name     = templateName,
                language = new { code = "en" },
                components
            }
        };

        var json    = JsonSerializer.Serialize(payload, _jsonOptions);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        _log.LogDebug("[WhatsApp] Sending template '{Template}' to {Phone}", templateName, phoneE164);

        var response = await _http.PostAsync($"{_phoneNumberId}/messages", content);
        var body     = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            _log.LogError("[WhatsApp] API error {Status} for template '{Template}': {Body}",
                (int)response.StatusCode, templateName, body);

            throw new WhatsAppApiException(
                $"WhatsApp API returned {(int)response.StatusCode}: {body}",
                (int)response.StatusCode);
        }

        _log.LogInformation("[WhatsApp] Sent template '{Template}' to {Phone}", templateName, phoneE164);
    }

    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy        = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition      = JsonIgnoreCondition.WhenWritingNull,
    };
}

/// <summary>Thrown when the Meta Cloud API returns a non-success HTTP status.</summary>
public class WhatsAppApiException(string message, int httpStatus)
    : Exception(message)
{
    public int HttpStatus { get; } = httpStatus;
}
