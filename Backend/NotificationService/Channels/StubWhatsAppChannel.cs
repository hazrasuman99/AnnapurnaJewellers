namespace NotificationService.Channels;

/// <summary>
/// MOD-25 MVP: No-op WhatsApp stub.
/// Logs what WOULD be sent so dev/test flows don't fail.
/// Replace with real WhatsApp Business API client in MOD-22.
/// </summary>
public class StubWhatsAppChannel(ILogger<StubWhatsAppChannel> log) : IWhatsAppChannel
{
    public Task SendTemplateAsync(string phoneE164, string templateName, IReadOnlyList<string> parameters)
    {
        log.LogInformation(
            "[WhatsApp-STUB] Would send template '{Template}' to {Phone} with params: {Params}",
            templateName, phoneE164, string.Join(", ", parameters));

        // Simulate occasional failure so retry path can be tested
        // (remove this in production)
        // throw new InvalidOperationException("WhatsApp stub deliberate failure");

        return Task.CompletedTask;
    }
}
