namespace NotificationService.Models;

/// <summary>
/// PRD MOD-25 FR-25-01 / FR-25-02: Per-user notification preferences.
/// Transactional notifications cannot be opted out of.
/// WhatsApp opt-out triggers email fallback for critical messages.
/// </summary>
public class NotificationPreference
{
    public Guid UserId { get; set; }

    /// <summary>Marketing/promotional emails (can be opted out).</summary>
    public bool MarketingEmail { get; set; } = true;

    /// <summary>Promotional WhatsApp messages (can be opted out).</summary>
    public bool MarketingWhatsApp { get; set; } = true;

    /// <summary>
    /// Order lifecycle WhatsApp messages.
    /// When false, critical transactional messages fall back to email (FR-25-02).
    /// </summary>
    public bool TransactionalWhatsApp { get; set; } = true;

    public DateTime UpdatedAt { get; set; }
}
