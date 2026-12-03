namespace NotificationService.Models;

/// <summary>
/// PRD MOD-25 FR-25-22: Delivery status log per notification.
/// Written on every send attempt; visible in admin order detail view.
/// Records are NEVER deleted — they form the audit trail for support queries.
/// </summary>
public class NotificationLog
{
    public Guid Id { get; set; }

    // ── Context ──────────────────────────────────────────────────────────────
    /// <summary>The order this notification relates to (nullable — some are account-level).</summary>
    public Guid? OrderId { get; set; }

    /// <summary>Recipient's userId (null for guest notifications).</summary>
    public Guid? UserId { get; set; }

    // ── Event ────────────────────────────────────────────────────────────────
    /// <summary>Notification type key — matches NotificationEvent constants.</summary>
    public string EventType { get; set; } = "";

    // ── Channel ──────────────────────────────────────────────────────────────
    /// <summary>"Email" | "WhatsApp"</summary>
    public string Channel { get; set; } = "Email";

    /// <summary>Recipient address: email address or WhatsApp number (+91…).</summary>
    public string Recipient { get; set; } = "";

    // ── Status ───────────────────────────────────────────────────────────────
    /// <summary>"Sent" | "Failed" | "Skipped"</summary>
    public string Status { get; set; } = "Sent";

    /// <summary>Error message if Status = "Failed".</summary>
    public string? ErrorMessage { get; set; }

    /// <summary>How many attempts have been made (1 = first try, up to 3).</summary>
    public int AttemptCount { get; set; } = 1;

    /// <summary>When to retry next; null = no retry scheduled.</summary>
    public DateTime? NextRetryAt { get; set; }

    // ── Timestamps ───────────────────────────────────────────────────────────
    public DateTime CreatedAt { get; set; }
    public DateTime? SentAt { get; set; }
}
