using System.Net;
using System.Net.Mail;
using OrderService.Email.IService;
using OrderService.Models;

namespace OrderService.Email.Service;

/// <summary>
/// Sends HTML transactional emails via SMTP.
/// Configuration keys: Email:From, Email:SmtpHost, Email:SmtpPort,
///                     Email:Username, Email:Password
/// </summary>
public class OrderEmailService : IOrderEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<OrderEmailService> _log;

    private const string SHOP_NAME    = "Annapurna Jewellers";
    private const string SHOP_CITY    = "Domjur, Howrah";
    private const string SHOP_PHONE   = "+91 98765 43210";
    private const string BRAND_COLOUR = "#B8860B"; // dark goldenrod
    // The website address used in email links (App:PublicUrl in settings)
    private string SHOP_URL => (_config["App:PublicUrl"] ?? "http://localhost:5173").TrimEnd('/');

    public OrderEmailService(IConfiguration config, ILogger<OrderEmailService> log)
    {
        _config = config;
        _log    = log;
    }

    // ── Public methods ──────────────────────────────────────────────────────────

    public Task SendOrderConfirmationAsync(Order order, string to, string name)
    {
        var isCod               = order.Status.ToString() == "PendingCODConfirmation";
        var isDesignConfirmation = order.Status.ToString() == "PendingConfirmation";

        var nextStep = isCod
            ? "Our team will call you shortly to confirm the order. Once confirmed, your jewellery will be crafted and dispatched."
            : isDesignConfirmation
                ? "Our craftsmen will review your custom design. We'll send you a payment link once the design is confirmed."
                : $"Please complete your payment within 15 minutes to confirm your order.";

        var subject = $"Order Confirmed — {order.OrderNumber} | {SHOP_NAME}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Thank you for your order, <strong>{Esc(name)}</strong>! 🪙</p>
            <p>We've received your order and it's being processed.</p>

            {OrderSummaryTable(order)}

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              <strong>What happens next?</strong><br/>
              {Esc(nextStep)}
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendPaymentConfirmedAsync(Order order, string to, string name)
    {
        var subject = $"Payment Received — {order.OrderNumber} | {SHOP_NAME}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Payment confirmed! ✅</p>
            <p>We've received your payment of <strong>{Fmt(order.TotalAmount)}</strong> for order <strong>{Esc(order.OrderNumber)}</strong>.</p>
            <p>Our craftsmen will now begin preparing your jewellery with care.</p>

            {OrderSummaryTable(order)}

            <div style="background:#f0fff4;border-left:4px solid #22c55e;padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              You can download your GST invoice from the
              <a href="{SHOP_URL}/orders/{order.Id}/invoice" style="color:{BRAND_COLOUR};">My Orders</a> page.
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendDesignConfirmedAsync(Order order, string to, string name)
    {
        var subject = $"Design Confirmed — Payment Link Ready | {order.OrderNumber}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Great news — your custom design is confirmed! 🎨</p>
            <p>Our master craftsmen have reviewed your design for order <strong>{Esc(order.OrderNumber)}</strong> and are ready to begin crafting.</p>

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              <strong>Action Required</strong><br/>
              A payment link has been sent to you. Please complete the payment of
              <strong>{Fmt(order.TotalAmount)}</strong> within 15 minutes to begin crafting.
            </div>

            {OrderSummaryTable(order)}
            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendCodConfirmedAsync(Order order, string to, string name)
    {
        var subject = $"COD Order Confirmed — {order.OrderNumber} | {SHOP_NAME}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your Cash on Delivery order is confirmed! 🎉</p>
            <p>Our team has confirmed your order <strong>{Esc(order.OrderNumber)}</strong>. We'll begin crafting your jewellery right away.</p>
            <p>You'll pay <strong>{Fmt(order.TotalAmount)}</strong> in cash when the order arrives.</p>

            {OrderSummaryTable(order)}

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              <strong>Delivery Promise</strong><br/>
              Expected delivery: <strong>{order.PromisedDeliveryFrom:dd MMM} – {order.PromisedDeliveryTo:dd MMM yyyy}</strong>
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendShippedAsync(Order order, string to, string name, string? trackingId = null)
    {
        var subject = $"Your Order Has Shipped! — {order.OrderNumber} | {SHOP_NAME}";

        var trackingNote = string.IsNullOrWhiteSpace(trackingId)
            ? "You'll receive tracking details shortly."
            : $"Your tracking ID is <strong>{Esc(trackingId)}</strong>.";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your order is on its way! 🚚</p>
            <p>Order <strong>{Esc(order.OrderNumber)}</strong> has been dispatched and is heading to you.</p>
            <p>{trackingNote}</p>

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              <strong>Delivering to:</strong><br/>
              {Esc(order.ShippingAddress?.RecipientName ?? name)}<br/>
              {Esc(order.ShippingAddress?.AddressLine1 ?? "")}{(string.IsNullOrWhiteSpace(order.ShippingAddress?.AddressLine2) ? "" : ", " + Esc(order.ShippingAddress.AddressLine2))}<br/>
              {Esc(order.ShippingAddress?.City ?? "")}, {Esc(order.ShippingAddress?.State ?? "")} – {Esc(order.ShippingAddress?.PostalCode ?? "")}
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendDeliveredAsync(Order order, string to, string name)
    {
        var subject = $"Order Delivered — {order.OrderNumber} | {SHOP_NAME}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your jewellery has been delivered! 💍</p>
            <p>We hope you love your order <strong>{Esc(order.OrderNumber)}</strong>.</p>
            <p>Annapurna Jewellers has been crafting jewellery with love for over 40 years,
               and we're grateful for your trust in us.</p>

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              You can download your GST invoice from the
              <a href="{SHOP_URL}/orders/{order.Id}/invoice" style="color:{BRAND_COLOUR};">My Orders</a> page.
              If you have any concerns about the item, please reach out within 7 days.
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendCancelledAsync(Order order, string to, string name, string? reason = null)
    {
        var subject = $"Order Cancelled — {order.OrderNumber} | {SHOP_NAME}";

        var reasonNote = string.IsNullOrWhiteSpace(reason)
            ? ""
            : $"<p><strong>Reason:</strong> {Esc(reason)}</p>";

        var refundNote = order.TotalAmount > 0
            ? "<p>If you paid online, your refund will be processed within 5–7 business days to your original payment method.</p>"
            : "";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your order has been cancelled.</p>
            <p>Order <strong>{Esc(order.OrderNumber)}</strong> (₹{order.TotalAmount:N2}) has been cancelled.</p>
            {reasonNote}
            {refundNote}

            <div style="background:#fef2f2;border-left:4px solid #ef4444;padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              If you didn't request this cancellation or have questions, please contact us immediately.
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendRefundInitiatedAsync(Order order, string to, string name)
    {
        var subject = $"Refund Initiated — {order.OrderNumber} | {SHOP_NAME}";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your refund is being processed. 💰</p>
            <p>We've initiated a refund of <strong>{Fmt(order.TotalAmount)}</strong> for order <strong>{Esc(order.OrderNumber)}</strong>.</p>
            <p>Refunds typically reflect within <strong>5–7 business days</strong>, depending on your bank.</p>

            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              If you don't see the refund after 7 business days, please contact your bank
              or reach out to us with your order number.
            </div>

            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    // ── MOD-11: Return & Refund emails ──────────────────────────────────────────

    public Task SendReturnApprovedAsync(Order order, string to, string name)
    {
        var subject = $"Return Approved — {order.OrderNumber} | {SHOP_NAME}";

        var approvalNote = string.IsNullOrWhiteSpace(order.ReturnApprovalNote)
            ? ""
            : $"""
              <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
                <strong>Instructions from our team:</strong><br/>{Esc(order.ReturnApprovalNote)}
              </div>
              """;

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your return has been approved ✅</p>
            <p>We have approved the return for order <strong>{Esc(order.OrderNumber)}</strong>.</p>
            {approvalNote}
            <p>Our logistics partner will contact you to arrange a pickup within <strong>2–3 business days</strong>.</p>
            <p>Once we receive and inspect the item, your refund will be processed within <strong>5–7 business days</strong>.</p>
            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    public Task SendRefundCompletedAsync(Order order, string to, string name)
    {
        var refundAmt = order.RefundAmount.HasValue
            ? Fmt(order.RefundAmount.Value)
            : Fmt(order.TotalAmount);

        var subject = $"Refund Completed — {order.OrderNumber} | {SHOP_NAME}";

        var txnLine = string.IsNullOrWhiteSpace(order.RefundTransactionId)
            ? ""
            : $"<p style=\"font-size:13px;color:#888;\">Transaction Reference: {Esc(order.RefundTransactionId)}</p>";

        var body = Layout(name, subject,
            $"""
            <p style="font-size:16px;color:#333;">Your refund has been completed ✅</p>
            <p>A refund of <strong>{refundAmt}</strong> for order <strong>{Esc(order.OrderNumber)}</strong>
               has been successfully credited to your original payment method.</p>
            {txnLine}
            <div style="background:#fffbf0;border-left:4px solid {BRAND_COLOUR};padding:14px 18px;margin:20px 0;border-radius:0 6px 6px 0;">
              If you haven't received the refund within 2 business days, please contact your bank
              with the transaction reference above, or reach out to us.
            </div>
            {ContactFooter()}
            """);

        return SendAsync(to, subject, body);
    }

    // ── Shared HTML helpers ─────────────────────────────────────────────────────

    private static string Esc(string? s) =>
        System.Net.WebUtility.HtmlEncode(s ?? "") ?? "";

    private static string Fmt(decimal amount) =>
        $"₹{amount:N2}";

    private static string OrderSummaryTable(Order order)
    {
        var rows = string.Join("", order.Items.Select(i =>
            $"""
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #f0e8d0;">{Esc(i.ProductName)}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #f0e8d0;text-align:center;">{i.Quantity}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #f0e8d0;text-align:right;">{Fmt(i.ItemTotal)}</td>
            </tr>
            """));

        // PRD FR-13-05: show the 3% / 5% GST split, never a flat 3%
        var gst = OrderGstBreakdown.From(order);
        var makingRow = gst.GstMaking > 0
            ? $"""
              <tr style="font-size:13px;color:#666;">
                <td colspan="2" style="padding:6px 12px;text-align:right;">GST @ 5% (Making Charges)</td>
                <td style="padding:6px 12px;text-align:right;">{Fmt(gst.GstMaking)}</td>
              </tr>
              """
            : "";

        return $"""
            <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
              <thead>
                <tr style="background:{BRAND_COLOUR};color:#fff;">
                  <th style="padding:10px 12px;text-align:left;">Item</th>
                  <th style="padding:10px 12px;text-align:center;">Qty</th>
                  <th style="padding:10px 12px;text-align:right;">Amount</th>
                </tr>
              </thead>
              <tbody>{rows}</tbody>
              <tfoot>
                <tr style="font-size:13px;color:#666;">
                  <td colspan="2" style="padding:6px 12px;text-align:right;">Subtotal</td>
                  <td style="padding:6px 12px;text-align:right;">{Fmt(order.SubTotal)}</td>
                </tr>
                <tr style="font-size:13px;color:#666;">
                  <td colspan="2" style="padding:6px 12px;text-align:right;">GST @ 3% (Metal + Wastage)</td>
                  <td style="padding:6px 12px;text-align:right;">{Fmt(gst.GstMetal)}</td>
                </tr>
                {makingRow}
                <tr style="font-weight:bold;font-size:15px;">
                  <td colspan="2" style="padding:10px 12px;text-align:right;border-top:2px solid {BRAND_COLOUR};">Total</td>
                  <td style="padding:10px 12px;text-align:right;border-top:2px solid {BRAND_COLOUR};">{Fmt(order.TotalAmount)}</td>
                </tr>
              </tfoot>
            </table>
            """;
    }

    private static string ContactFooter() =>
        $"""
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;"/>
        <p style="font-size:13px;color:#9ca3af;">
          Questions? Call us at <strong>{SHOP_PHONE}</strong> or reply to this email.<br/>
          {SHOP_NAME} · {SHOP_CITY}
        </p>
        """;

    private static string Layout(string name, string previewText, string content) => $"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="utf-8"/>
          <meta name="viewport" content="width=device-width,initial-scale=1"/>
          <title>{Esc(previewText)}</title>
        </head>
        <body style="margin:0;padding:0;background:#f9fafb;font-family:Arial,sans-serif;color:#111;">
          <!-- Preview text (hidden) -->
          <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">
            {Esc(previewText)}
            &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
          </div>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 0;">
            <tr><td align="center">
              <table width="600" cellpadding="0" cellspacing="0"
                     style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">

                <!-- Header -->
                <tr>
                  <td style="background:{BRAND_COLOUR};padding:24px 32px;">
                    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:bold;letter-spacing:.5px;">
                      {Esc(SHOP_NAME)}
                    </h1>
                    <p style="margin:4px 0 0;color:rgba(255,255,255,.8);font-size:12px;">
                      Crafting memories since 1984 · {Esc(SHOP_CITY)}
                    </p>
                  </td>
                </tr>

                <!-- Greeting -->
                <tr>
                  <td style="padding:28px 32px 0;">
                    <p style="margin:0 0 8px;font-size:14px;color:#6b7280;">Dear {Esc(name)},</p>
                  </td>
                </tr>

                <!-- Body -->
                <tr>
                  <td style="padding:0 32px 28px;">
                    {content}
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background:#f9fafb;padding:16px 32px;text-align:center;">
                    <p style="margin:0;font-size:12px;color:#9ca3af;">
                      © {DateTime.UtcNow.Year} {Esc(SHOP_NAME)}. All rights reserved.<br/>
                      This is an automated email. Please do not reply directly.
                    </p>
                  </td>
                </tr>

              </table>
            </td></tr>
          </table>
        </body>
        </html>
        """;

    // ── SMTP send (fire-and-forget safe) ────────────────────────────────────────

    private async Task SendAsync(string to, string subject, string htmlBody)
    {
        // Silently skip if email is not configured (dev mode)
        var host = _config["Email:SmtpHost"];
        if (string.IsNullOrWhiteSpace(host))
        {
            _log.LogInformation("[Email] SMTP not configured — skipping: {Subject} → {To}", subject, to);
            return;
        }

        if (string.IsNullOrWhiteSpace(to))
        {
            _log.LogWarning("[Email] Empty recipient — skipping: {Subject}", subject);
            return;
        }

        try
        {
            var from = _config["Email:From"] ?? "no-reply@annapurnajewellers.com";
            var msg  = new MailMessage
            {
                From       = new MailAddress(from, SHOP_NAME),
                Subject    = subject,
                Body       = htmlBody,
                IsBodyHtml = true
            };
            msg.To.Add(to);

            using var client = new SmtpClient(host, int.Parse(_config["Email:SmtpPort"] ?? "587"))
            {
                Credentials = new NetworkCredential(
                    _config["Email:Username"],
                    _config["Email:Password"]
                ),
                EnableSsl = true,
                Timeout   = 10_000
            };

            await client.SendMailAsync(msg);
            _log.LogInformation("[Email] Sent: {Subject} → {To}", subject, to);
        }
        catch (Exception ex)
        {
            // Never let an email failure crash the endpoint
            _log.LogError(ex, "[Email] Failed to send: {Subject} → {To}", subject, to);
        }
    }
}
