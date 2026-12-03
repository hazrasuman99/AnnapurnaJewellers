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
            NotificationEvent.OrderConfirmed       => OrderConfirmed(req),
            NotificationEvent.OrderShipped         => OrderShipped(req),
            NotificationEvent.OrderOutForDelivery  => OrderOutForDelivery(req),
            NotificationEvent.OrderDelivered       => OrderDelivered(req),
            NotificationEvent.OrderCancelled       => OrderCancelled(req),
            NotificationEvent.RefundInitiated      => RefundInitiated(req),
            NotificationEvent.BalancePaymentRequest=> BalancePaymentRequest(req),
            NotificationEvent.AdminHighValueAlert  => AdminHighValueAlert(req),
            NotificationEvent.BackInStock          => BackInStock(req),
            _                                      => GenericFallback(req)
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
}
