namespace NotificationService.Channels;

/// <summary>
/// WhatsApp channel interface.
/// MVP implementation is a no-op stub; replaced by MOD-22 integration.
/// FR-25-21: failures are logged and email fallback is triggered by the caller.
/// </summary>
public interface IWhatsAppChannel
{
    /// <summary>
    /// Send a WhatsApp message using a named template.
    /// Throws on failure so the caller can log and fall back to email.
    /// </summary>
    /// <param name="phoneE164">Recipient in E.164 format: +919876543210</param>
    /// <param name="templateName">WhatsApp Business API template name</param>
    /// <param name="parameters">Template variable values in order</param>
    Task SendTemplateAsync(string phoneE164, string templateName, IReadOnlyList<string> parameters);
}
