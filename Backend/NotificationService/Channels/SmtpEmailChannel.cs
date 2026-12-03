using System.Net;
using System.Net.Mail;

namespace NotificationService.Channels;

/// <summary>
/// SMTP email channel.
/// Config keys: Email:From, Email:SmtpHost, Email:SmtpPort,
///              Email:Username, Email:Password
/// When SmtpHost is absent (dev mode), logs and skips silently.
/// </summary>
public class SmtpEmailChannel(IConfiguration config, ILogger<SmtpEmailChannel> log)
    : IEmailChannel
{
    private const string ShopName = "Annapurna Jewellers";

    public async Task SendAsync(string to, string subject, string htmlBody)
    {
        var host = config["Email:SmtpHost"];
        if (string.IsNullOrWhiteSpace(host))
        {
            log.LogInformation("[SMTP] Not configured — skipping: {Subject} → {To}", subject, to);
            return;
        }

        var from = config["Email:From"] ?? "no-reply@annapurnajewellers.com";
        var msg  = new MailMessage
        {
            From       = new MailAddress(from, ShopName),
            Subject    = subject,
            Body       = htmlBody,
            IsBodyHtml = true
        };
        msg.To.Add(to);

        using var client = new SmtpClient(host, int.Parse(config["Email:SmtpPort"] ?? "587"))
        {
            Credentials = new NetworkCredential(config["Email:Username"], config["Email:Password"]),
            EnableSsl   = true,
            Timeout     = 10_000
        };

        await client.SendMailAsync(msg);
        log.LogInformation("[SMTP] Sent: {Subject} → {To}", subject, to);
    }
}
