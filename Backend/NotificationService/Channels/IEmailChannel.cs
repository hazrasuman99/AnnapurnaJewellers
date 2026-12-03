namespace NotificationService.Channels;

public interface IEmailChannel
{
    /// <summary>
    /// Send an HTML email.
    /// Returns true on success; throws on failure (caller handles retry).
    /// </summary>
    Task SendAsync(string to, string subject, string htmlBody);
}
