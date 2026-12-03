namespace NotificationService.DTOs;

// ── Event type constants ─────────────────────────────────────────────────────
public static class NotificationEvent
{
    // Order lifecycle (transactional — cannot be opted out of)
    public const string OrderConfirmed          = "ORDER_CONFIRMED";
    public const string OrderShipped            = "ORDER_SHIPPED";
    public const string OrderOutForDelivery     = "ORDER_OUT_FOR_DELIVERY";
    public const string OrderDelivered          = "ORDER_DELIVERED";
    public const string OrderCancelled          = "ORDER_CANCELLED";
    public const string RefundInitiated         = "REFUND_INITIATED";
    public const string RefundCompleted         = "REFUND_COMPLETED";
    public const string BalancePaymentRequest   = "BALANCE_PAYMENT_REQUEST";
    public const string VerificationPending     = "VERIFICATION_PENDING";

    // Admin
    public const string AdminNewOrderAlert      = "ADMIN_NEW_ORDER_ALERT";
    public const string AdminHighValueAlert     = "ADMIN_HIGH_VALUE_ALERT";

    // Post-purchase (marketing — can be opted out of)
    public const string ReviewInvitation        = "REVIEW_INVITATION";
    public const string BackInStock             = "BACK_IN_STOCK";

    // Account
    public const string PasswordReset          = "PASSWORD_RESET";
    public const string EmailVerification       = "EMAIL_VERIFICATION";
    public const string AccountDeactivation     = "ACCOUNT_DEACTIVATION";
}

// ── Inbound request DTOs ────────────────────────────────────────────────────

/// <summary>POST /api/notifications/send — called by other services.</summary>
public class SendNotificationRequest
{
    public string EventType { get; set; } = "";

    // Context
    public Guid? OrderId { get; set; }
    public Guid? UserId  { get; set; }

    // Recipient
    public string RecipientEmail  { get; set; } = "";
    public string RecipientName   { get; set; } = "";
    public string? RecipientPhone { get; set; }  // E.164, used for WhatsApp

    // Event-specific payload (serialised JSON blob)
    public Dictionary<string, string> Payload { get; set; } = new();
}

/// <summary>Admin response — delivery status per notification.</summary>
public class NotificationLogDto
{
    public Guid   Id          { get; set; }
    public Guid?  OrderId     { get; set; }
    public string EventType   { get; set; } = "";
    public string Channel     { get; set; } = "";
    public string Recipient   { get; set; } = "";
    public string Status      { get; set; } = "";
    public string? Error      { get; set; }
    public int    AttemptCount{ get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? SentAt   { get; set; }
}

/// <summary>Customer preference update request.</summary>
public class UpdatePreferencesRequest
{
    public bool MarketingEmail       { get; set; } = true;
    public bool MarketingWhatsApp    { get; set; } = true;
    public bool TransactionalWhatsApp{ get; set; } = true;
}
