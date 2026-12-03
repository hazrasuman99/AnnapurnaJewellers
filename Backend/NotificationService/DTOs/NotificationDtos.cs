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

    // MOD-22: OTP (WhatsApp-first)
    public const string OtpLogin               = "OTP_LOGIN";
    public const string OtpCheckout            = "OTP_CHECKOUT";

    // MOD-22: Custom Orders (MOD-21 lifecycle events)
    public const string CustomOrderReceived    = "CUSTOM_ORDER_RECEIVED";
    public const string CustomOrderQuoteSent   = "CUSTOM_ORDER_QUOTE_SENT";
    public const string CustomOrderInProduction = "CUSTOM_ORDER_IN_PRODUCTION";
    public const string CustomOrderReadyForApproval = "CUSTOM_ORDER_READY_FOR_APPROVAL";
    public const string CustomOrderFulfilled   = "CUSTOM_ORDER_FULFILLED";
    public const string CustomOrderCancelled   = "CUSTOM_ORDER_CANCELLED";

    // MOD-22: Gold Savings Scheme reminders
    public const string GoldSchemeInstalment   = "GOLD_SCHEME_INSTALMENT_DUE";
    public const string GoldSchemeCompleted    = "GOLD_SCHEME_COMPLETED";
    public const string GoldSchemeWipPhoto     = "GOLD_SCHEME_WIP_PHOTO";

    // MOD-22: Promotional blast (opted-in users only)
    public const string PromoBroadcast         = "PROMO_BROADCAST";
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

// ── MOD-22: Convenience request types ──────────────────────────────────────

/// <summary>Send a one-time password via WhatsApp (and SMS fallback email).</summary>
public class SendOtpRequest
{
    public string   PhoneE164 { get; set; } = "";
    public string   OtpCode   { get; set; } = "";
    public string   Purpose   { get; set; } = "login"; // "login" | "checkout"
    public Guid?    UserId    { get; set; }
    /// <summary>Fallback email if WhatsApp delivery fails.</summary>
    public string?  Email     { get; set; }
    public string?  Name      { get; set; }
}

/// <summary>Admin broadcast to opted-in users.</summary>
public class PromoBroadcastRequest
{
    /// <summary>List of recipient phone numbers in E.164 format.</summary>
    public List<PromoBroadcastRecipient> Recipients { get; set; } = new();
    public string TemplateName { get; set; } = "";
    public List<string> Parameters { get; set; } = new();
}

public class PromoBroadcastRecipient
{
    public string PhoneE164 { get; set; } = "";
    public string Name      { get; set; } = "";
    public Guid?  UserId    { get; set; }
}

/// <summary>MOD-22: Incoming Meta webhook event (delivery status / read receipts).</summary>
public class MetaWebhookPayload
{
    public string? Object { get; set; }
    public List<MetaWebhookEntry>? Entry { get; set; }
}

public class MetaWebhookEntry
{
    public string? Id { get; set; }
    public List<MetaWebhookChange>? Changes { get; set; }
}

public class MetaWebhookChange
{
    public MetaWebhookValue? Value { get; set; }
    public string? Field { get; set; }
}

public class MetaWebhookValue
{
    public List<MetaWebhookStatus>? Statuses { get; set; }
    public List<MetaWebhookMessage>? Messages { get; set; }
}

public class MetaWebhookStatus
{
    public string? Id         { get; set; }
    public string? Status     { get; set; }  // sent | delivered | read | failed
    public string? RecipientId { get; set; }
    public long?   Timestamp  { get; set; }
}

public class MetaWebhookMessage
{
    public string? From      { get; set; }
    public string? Id        { get; set; }
    public string? Type      { get; set; }
    public MetaWebhookText? Text { get; set; }
}

public class MetaWebhookText
{
    public string? Body { get; set; }
}
