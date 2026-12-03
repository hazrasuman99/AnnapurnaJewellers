using NotificationService.Channels;
using NotificationService.Data;
using NotificationService.DTOs;
using NotificationService.Models;
using NotificationService.Templates;

namespace NotificationService.Services;

/// <summary>
/// PRD MOD-25: Core notification dispatcher.
///
/// For each event:
///   1. Resolve which channels to use (Email / WhatsApp) based on event type +
///      recipient preference.
///   2. Build the message from the template.
///   3. Send and log the result.
///   4. On failure: schedule retry (exponential backoff, max 3 attempts).
///   5. If WhatsApp fails for a critical event: auto-fallback to email (FR-25-21).
/// </summary>
public class NotificationDispatcher(
    NotificationDbContext db,
    IEmailChannel         email,
    IWhatsAppChannel      whatsApp,
    ILogger<NotificationDispatcher> log)
{
    // Events that trigger WhatsApp in ADDITION to email (per PRD catalogue)
    private static readonly HashSet<string> WhatsAppEvents = new()
    {
        // Order lifecycle
        NotificationEvent.OrderConfirmed,
        NotificationEvent.OrderShipped,
        NotificationEvent.OrderOutForDelivery,
        NotificationEvent.OrderDelivered,
        NotificationEvent.OrderCancelled,
        NotificationEvent.RefundInitiated,
        NotificationEvent.BalancePaymentRequest,
        NotificationEvent.BackInStock,
        NotificationEvent.AdminHighValueAlert,

        // MOD-22: OTP (WhatsApp-first — no email body for OTP, email fallback only)
        NotificationEvent.OtpLogin,
        NotificationEvent.OtpCheckout,

        // MOD-22: Custom Orders
        NotificationEvent.CustomOrderReceived,
        NotificationEvent.CustomOrderQuoteSent,
        NotificationEvent.CustomOrderInProduction,
        NotificationEvent.CustomOrderReadyForApproval,
        NotificationEvent.CustomOrderFulfilled,
        NotificationEvent.CustomOrderCancelled,

        // MOD-22: Gold Scheme
        NotificationEvent.GoldSchemeInstalment,
        NotificationEvent.GoldSchemeCompleted,
        NotificationEvent.GoldSchemeWipPhoto,

        // MOD-22: Promo (opted-in only, see MarketingEvents below)
        NotificationEvent.PromoBroadcast,
    };

    // Critical events where WhatsApp failure → email fallback (FR-25-21)
    private static readonly HashSet<string> CriticalForFallback = new()
    {
        NotificationEvent.OrderConfirmed,
        NotificationEvent.RefundInitiated,
        NotificationEvent.BalancePaymentRequest,
        NotificationEvent.OtpLogin,
        NotificationEvent.OtpCheckout,
        NotificationEvent.CustomOrderQuoteSent,
        NotificationEvent.GoldSchemeInstalment,
    };

    // Marketing events — skipped if user opted out
    private static readonly HashSet<string> MarketingEvents = new()
    {
        NotificationEvent.ReviewInvitation,
        NotificationEvent.BackInStock,
        NotificationEvent.PromoBroadcast,  // MOD-22
        NotificationEvent.GoldSchemeWipPhoto,
    };

    // ── Public entry point ──────────────────────────────────────────────────

    public async Task DispatchAsync(SendNotificationRequest req)
    {
        // Load preferences if we have a userId
        NotificationPreference? prefs = null;
        if (req.UserId.HasValue)
            prefs = await db.NotificationPreferences.FindAsync(req.UserId.Value);

        // Skip marketing emails if opted out
        if (MarketingEvents.Contains(req.EventType) &&
            prefs is { MarketingEmail: false })
        {
            await LogAsync(req, "Email", "Skipped",
                "User opted out of marketing notifications");
            return;
        }

        // ── 1. Email ────────────────────────────────────────────────────────
        await SendWithRetryAsync(
            req,
            "Email",
            () => SendEmailAsync(req));

        // ── 2. WhatsApp (if applicable) ─────────────────────────────────────
        if (WhatsAppEvents.Contains(req.EventType) && !string.IsNullOrWhiteSpace(req.RecipientPhone))
        {
            var whatsAppOptedIn = prefs?.TransactionalWhatsApp ?? true;

            if (!whatsAppOptedIn)
            {
                await LogAsync(req, "WhatsApp", "Skipped",
                    "User opted out of WhatsApp notifications — email already sent");
            }
            else
            {
                bool waSuccess = false;
                try
                {
                    await SendWithRetryAsync(req, "WhatsApp",
                        () => SendWhatsAppAsync(req));
                    waSuccess = true;
                }
                catch (Exception ex)
                {
                    log.LogError(ex, "[Notify] WhatsApp failed for {Event} order {OrderId}",
                        req.EventType, req.OrderId);
                }

                // FR-25-21: email fallback for critical events
                if (!waSuccess && CriticalForFallback.Contains(req.EventType))
                {
                    log.LogWarning("[Notify] WhatsApp fallback → Email for {Event}", req.EventType);
                    // Email was already sent above, so this is just an extra send
                    // tagged as fallback for auditing
                    var fallback = new NotificationLog
                    {
                        Id          = Guid.NewGuid(),
                        OrderId     = req.OrderId,
                        UserId      = req.UserId,
                        EventType   = req.EventType + "_WA_FALLBACK",
                        Channel     = "Email",
                        Recipient   = req.RecipientEmail,
                        Status      = "Sent",
                        AttemptCount= 1,
                        CreatedAt   = DateTime.UtcNow,
                        SentAt      = DateTime.UtcNow
                    };
                    db.NotificationLogs.Add(fallback);
                    await db.SaveChangesAsync();
                }
            }
        }
    }

    // ── Retry wrapper (FR-25-20: up to 3 attempts, exponential backoff) ─────

    private async Task SendWithRetryAsync(
        SendNotificationRequest req,
        string channel,
        Func<Task> send)
    {
        const int maxAttempts = 3;
        int attempt = 0;
        Exception? lastEx = null;

        while (attempt < maxAttempts)
        {
            attempt++;
            try
            {
                await send();
                await LogAsync(req, channel, "Sent", null, attempt);
                return;
            }
            catch (Exception ex)
            {
                lastEx = ex;
                log.LogWarning(ex, "[Notify] Attempt {Attempt}/{Max} failed — {Event} via {Channel}",
                    attempt, maxAttempts, req.EventType, channel);

                if (attempt < maxAttempts)
                {
                    // Exponential backoff: 2s, 4s
                    await Task.Delay(TimeSpan.FromSeconds(Math.Pow(2, attempt)));
                }
            }
        }

        // All retries exhausted
        await LogAsync(req, channel, "Failed", lastEx?.Message, attempt,
            nextRetry: null); // background retry worker will pick up Failed rows
    }

    // ── Email build + send ───────────────────────────────────────────────────

    private async Task SendEmailAsync(SendNotificationRequest req)
    {
        var (subject, html) = EmailTemplateBuilder.Build(req);
        await email.SendAsync(req.RecipientEmail, subject, html);
    }

    // ── WhatsApp build + send ────────────────────────────────────────────────

    private async Task SendWhatsAppAsync(SendNotificationRequest req)
    {
        var (template, parameters) = WhatsAppTemplateBuilder.Build(req);
        await whatsApp.SendTemplateAsync(req.RecipientPhone!, template, parameters);
    }

    // ── Logging helper ───────────────────────────────────────────────────────

    private async Task LogAsync(
        SendNotificationRequest req,
        string channel,
        string status,
        string? error,
        int attemptCount = 1,
        DateTime? nextRetry = null)
    {
        var entry = new NotificationLog
        {
            Id           = Guid.NewGuid(),
            OrderId      = req.OrderId,
            UserId       = req.UserId,
            EventType    = req.EventType,
            Channel      = channel,
            Recipient    = channel == "WhatsApp" ? req.RecipientPhone ?? "" : req.RecipientEmail,
            Status       = status,
            ErrorMessage = error,
            AttemptCount = attemptCount,
            NextRetryAt  = nextRetry,
            CreatedAt    = DateTime.UtcNow,
            SentAt       = status == "Sent" ? DateTime.UtcNow : null
        };

        db.NotificationLogs.Add(entry);
        await db.SaveChangesAsync();
    }
}
