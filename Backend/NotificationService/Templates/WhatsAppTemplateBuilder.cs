using NotificationService.DTOs;

namespace NotificationService.Templates;

/// <summary>
/// PRD MOD-25: Maps notification events to WhatsApp Business API template names
/// and their ordered parameter lists.
///
/// Template names follow WhatsApp naming convention (snake_case, approved in WA Business
/// Manager). Stubs correspond to the StubWhatsAppChannel in MVP; real templates
/// must be approved via Meta before going live (MOD-22).
/// </summary>
public static class WhatsAppTemplateBuilder
{
    public static (string TemplateName, IReadOnlyList<string> Parameters)
        Build(SendNotificationRequest req)
    {
        return req.EventType switch
        {
            // Order lifecycle
            NotificationEvent.OrderConfirmed       => OrderConfirmed(req),
            NotificationEvent.OrderShipped         => OrderShipped(req),
            NotificationEvent.OrderOutForDelivery  => OrderOutForDelivery(req),
            NotificationEvent.OrderDelivered       => OrderDelivered(req),
            NotificationEvent.OrderCancelled       => OrderCancelled(req),
            NotificationEvent.RefundInitiated      => RefundInitiated(req),
            NotificationEvent.BalancePaymentRequest=> BalancePaymentRequest(req),
            NotificationEvent.AdminHighValueAlert  => AdminHighValueAlert(req),
            NotificationEvent.BackInStock          => BackInStock(req),

            // MOD-22: OTP
            NotificationEvent.OtpLogin             => OtpLogin(req),
            NotificationEvent.OtpCheckout          => OtpCheckout(req),

            // MOD-22: Custom Orders
            NotificationEvent.CustomOrderReceived        => CustomOrderReceived(req),
            NotificationEvent.CustomOrderQuoteSent       => CustomOrderQuoteSent(req),
            NotificationEvent.CustomOrderInProduction    => CustomOrderInProduction(req),
            NotificationEvent.CustomOrderReadyForApproval=> CustomOrderReadyForApproval(req),
            NotificationEvent.CustomOrderFulfilled       => CustomOrderFulfilled(req),
            NotificationEvent.CustomOrderCancelled       => CustomOrderCancelled(req),

            // MOD-22: Gold Scheme
            NotificationEvent.GoldSchemeInstalment  => GoldSchemeInstalment(req),
            NotificationEvent.GoldSchemeCompleted   => GoldSchemeCompleted(req),
            NotificationEvent.GoldSchemeWipPhoto    => GoldSchemeWipPhoto(req),

            // MOD-22: Promo
            NotificationEvent.PromoBroadcast        => PromoBroadcast(req),

            _                                       => GenericFallback(req)
        };
    }

    private static string P(string key, SendNotificationRequest req, string fallback = "")
        => req.Payload.TryGetValue(key, out var v) ? v : fallback;

    // ── Template mappings ────────────────────────────────────────────────────
    // Each tuple: (approved template name, [param1, param2, ...])
    // Parameters match the {{1}} {{2}} placeholders in the approved WA template.

    private static (string, IReadOnlyList<string>) OrderConfirmed(SendNotificationRequest r) =>
        ("anj_order_confirmed", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—"),
            P("amount", r, "—")
        });

    private static (string, IReadOnlyList<string>) OrderShipped(SendNotificationRequest r) =>
        ("anj_order_shipped", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—"),
            P("courierName", r, "our courier"),
            P("trackingId", r, ""),
            P("trackingUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) OrderOutForDelivery(SendNotificationRequest r) =>
        ("anj_out_for_delivery", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—")
        });

    private static (string, IReadOnlyList<string>) OrderDelivered(SendNotificationRequest r) =>
        ("anj_order_delivered", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—")
        });

    private static (string, IReadOnlyList<string>) OrderCancelled(SendNotificationRequest r) =>
        ("anj_order_cancelled", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—"),
            P("reason", r, "as requested")
        });

    private static (string, IReadOnlyList<string>) RefundInitiated(SendNotificationRequest r) =>
        ("anj_refund_initiated", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—"),
            P("refundAmount", r, "—")
        });

    private static (string, IReadOnlyList<string>) BalancePaymentRequest(SendNotificationRequest r) =>
        ("anj_balance_payment", new[]
        {
            r.RecipientName,
            P("orderNumber", r, "—"),
            P("balanceAmount", r, "—"),
            P("paymentUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) AdminHighValueAlert(SendNotificationRequest r) =>
        ("anj_admin_high_value", new[]
        {
            P("orderNumber", r, "—"),
            P("amount", r, "—"),
            P("customerName", r, "—"),
            P("customerPhone", r, "—")
        });

    private static (string, IReadOnlyList<string>) BackInStock(SendNotificationRequest r) =>
        ("anj_back_in_stock", new[]
        {
            r.RecipientName,
            P("productName", r, "your wishlisted item"),
            P("productUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) GenericFallback(SendNotificationRequest r) =>
        ("anj_generic_update", new[]
        {
            r.RecipientName,
            P("message", r, "Please check your account for updates.")
        });

    // ── MOD-22: OTP ──────────────────────────────────────────────────────────
    // Template: "Your {{1}} OTP for Annapurna Jewellers is *{{2}}*. Valid for 10 minutes. Do not share."

    private static (string, IReadOnlyList<string>) OtpLogin(SendNotificationRequest r) =>
        ("anj_otp_auth", new[]
        {
            "login",
            P("otp", r, "------")
        });

    private static (string, IReadOnlyList<string>) OtpCheckout(SendNotificationRequest r) =>
        ("anj_otp_auth", new[]
        {
            "checkout",
            P("otp", r, "------")
        });

    // ── MOD-22: Custom Orders ─────────────────────────────────────────────────

    private static (string, IReadOnlyList<string>) CustomOrderReceived(SendNotificationRequest r) =>
        ("anj_custom_order_received", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("jewelleryType", r, "jewellery")
        });

    private static (string, IReadOnlyList<string>) CustomOrderQuoteSent(SendNotificationRequest r) =>
        ("anj_custom_order_quoted", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("quotedAmount", r, "—"),
            P("validUntil", r, ""),
            P("reviewUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) CustomOrderInProduction(SendNotificationRequest r) =>
        ("anj_custom_order_production", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("estimatedDate", r, "")
        });

    private static (string, IReadOnlyList<string>) CustomOrderReadyForApproval(SendNotificationRequest r) =>
        ("anj_custom_order_ready", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("approvalUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) CustomOrderFulfilled(SendNotificationRequest r) =>
        ("anj_custom_order_fulfilled", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("orderNumber", r, "")
        });

    private static (string, IReadOnlyList<string>) CustomOrderCancelled(SendNotificationRequest r) =>
        ("anj_custom_order_cancelled", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("reason", r, "as requested")
        });

    // ── MOD-22: Gold Savings Scheme ──────────────────────────────────────────

    private static (string, IReadOnlyList<string>) GoldSchemeInstalment(SendNotificationRequest r) =>
        ("anj_gold_instalment_due", new[]
        {
            r.RecipientName,
            P("schemeName", r, "Gold Savings"),
            P("instalmentNumber", r, ""),
            P("amount", r, "—"),
            P("dueDate", r, ""),
            P("payUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) GoldSchemeCompleted(SendNotificationRequest r) =>
        ("anj_gold_scheme_complete", new[]
        {
            r.RecipientName,
            P("schemeName", r, "Gold Savings"),
            P("totalWeight", r, "—"),
            P("redeemUrl", r, "")
        });

    private static (string, IReadOnlyList<string>) GoldSchemeWipPhoto(SendNotificationRequest r) =>
        ("anj_gold_wip_photo", new[]
        {
            r.RecipientName,
            P("requestNumber", r, "—"),
            P("message", r, "Your piece is coming along beautifully! 💍")
        });

    // ── MOD-22: Promo ─────────────────────────────────────────────────────────

    private static (string, IReadOnlyList<string>) PromoBroadcast(SendNotificationRequest r) =>
        (P("templateName", r, "anj_promo_generic"),
         P("message", r, "") == ""
            ? new[] { r.RecipientName }
            : new[] { r.RecipientName, P("message", r, "") });
}
