using NotificationService.DTOs;

namespace NotificationService.Templates;

/// <summary>
/// PRD MOD-25: Builds branded HTML email bodies for all 16 notification events.
/// Brand colours match existing OrderEmailService in OrderService:
///   #B8860B  (dark goldenrod — primary brand gold)
///   #8B6914  (darker shade for borders/lines)
///   #FFF8DC   (light gold background — cornsilk)
/// </summary>
public static class EmailTemplateBuilder
{
    private const string Brand      = "Annapurna Jewellers";
    private const string Gold       = "#B8860B";
    private const string GoldDark   = "#8B6914";
    private const string GoldLight  = "#FFF8DC";
    private const string TextDark   = "#2C2C2C";

    public static (string Subject, string Html) Build(SendNotificationRequest req)
    {
        return req.EventType switch
        {
            NotificationEvent.OrderConfirmed       => OrderConfirmed(req),
            NotificationEvent.OrderShipped         => OrderShipped(req),
            NotificationEvent.OrderOutForDelivery  => OrderOutForDelivery(req),
            NotificationEvent.OrderDelivered       => OrderDelivered(req),
            NotificationEvent.OrderCancelled       => OrderCancelled(req),
            NotificationEvent.RefundInitiated      => RefundInitiated(req),
            NotificationEvent.RefundCompleted      => RefundCompleted(req),
            NotificationEvent.BalancePaymentRequest=> BalancePaymentRequest(req),
            NotificationEvent.VerificationPending  => VerificationPending(req),
            NotificationEvent.AdminNewOrderAlert   => AdminNewOrderAlert(req),
            NotificationEvent.AdminHighValueAlert  => AdminHighValueAlert(req),
            NotificationEvent.ReviewInvitation     => ReviewInvitation(req),
            NotificationEvent.BackInStock          => BackInStock(req),
            NotificationEvent.PasswordReset        => PasswordReset(req),
            NotificationEvent.EmailVerification    => EmailVerification(req),
            NotificationEvent.AccountDeactivation  => AccountDeactivation(req),
            _                                      => GenericFallback(req)
        };
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private static string P(string key, SendNotificationRequest req, string fallback = "")
        => req.Payload.TryGetValue(key, out var v) ? v : fallback;

    private static string Wrap(string preheader, string bodyHtml) => $"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8"/>
          <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          <title>{Brand}</title>
        </head>
        <body style="margin:0;padding:0;background:#F5F5F5;font-family:Georgia,serif;">
          <!-- preheader (hidden) -->
          <span style="display:none;max-height:0;overflow:hidden;">{preheader}</span>

          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td align="center" style="padding:24px 16px;">
                <table width="600" cellpadding="0" cellspacing="0" role="presentation"
                       style="background:#FFFFFF;border-radius:8px;overflow:hidden;
                              box-shadow:0 2px 8px rgba(0,0,0,.08);">

                  <!-- Header -->
                  <tr>
                    <td style="background:{Gold};padding:28px 32px;text-align:center;">
                      <p style="margin:0;font-size:11px;letter-spacing:3px;color:#FFF8DC;
                                 text-transform:uppercase;">Est. 1962 · Kolkata</p>
                      <h1 style="margin:8px 0 0;font-size:26px;font-weight:400;
                                 color:#FFFFFF;letter-spacing:1px;">{Brand}</h1>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:36px 40px;color:{TextDark};font-size:15px;
                                line-height:1.7;">
                      {bodyHtml}
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background:{GoldLight};padding:20px 40px;
                                border-top:1px solid {GoldDark};text-align:center;">
                      <p style="margin:0;font-size:12px;color:#666;">
                        {Brand} · 14 Jawaharlal Nehru Road, Kolkata 700 013<br/>
                        <a href="mailto:care@annapurnajewellers.com"
                           style="color:{Gold};text-decoration:none;">
                          care@annapurnajewellers.com
                        </a>
                        &nbsp;|&nbsp;+91 33 2282 1234
                      </p>
                      <p style="margin:10px 0 0;font-size:11px;color:#999;">
                        You received this email because you have an account with {Brand}.
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
        """;

    private static string OrderBadge(string orderNo) =>
        $"""<p style="margin:0 0 20px;padding:12px 20px;background:{GoldLight};
              border-left:4px solid {Gold};border-radius:4px;font-size:14px;">
           <strong>Order:</strong> {orderNo}
         </p>""";

    private static string Btn(string label, string url) =>
        $"""<p style="margin:28px 0 0;text-align:center;">
           <a href="{url}" style="display:inline-block;padding:14px 36px;
              background:{Gold};color:#FFFFFF;text-decoration:none;
              border-radius:4px;font-size:15px;letter-spacing:.5px;">{label}</a>
         </p>""";

    // ── Templates ─────────────────────────────────────────────────────────────

    private static (string, string) OrderConfirmed(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var amount  = P("amount", r, "—");
        var items   = P("itemsSummary", r, "your order");

        return ($"Your Order {orderNo} is Confirmed ✨", Wrap(
            $"Your order {orderNo} has been confirmed.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Your order is confirmed ✨
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Thank you for choosing <strong>{Brand}</strong>. We have received your order
               and our artisans will begin crafting your jewellery with the utmost care.</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Items</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{items}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#555;font-size:14px;">Order Total</td>
                <td style="padding:8px 0;font-size:14px;font-weight:600;color:{Gold};">₹{amount}</td>
              </tr>
            </table>
            <p>You will receive another update once your order is dispatched.</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) OrderShipped(SendNotificationRequest r)
    {
        var name     = r.RecipientName;
        var orderNo  = P("orderNumber", r, "—");
        var courier  = P("courierName", r, "our courier");
        var tracking = P("trackingId", r, "");
        var trackUrl = P("trackingUrl", r, "#");
        var eta      = P("estimatedDelivery", r, "");

        return ($"Your Order {orderNo} Has Been Shipped 🚚", Wrap(
            $"Your order is on its way! Tracking: {tracking}",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Your order is on its way! 🚚
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Great news — your order has been handed over to <strong>{courier}</strong>
               and is now on its way to you.</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Courier</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{courier}</td>
              </tr>
              {(string.IsNullOrEmpty(tracking) ? "" : $"""
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Tracking ID</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{tracking}</td>
              </tr>
              """)}
              {(string.IsNullOrEmpty(eta) ? "" : $"""
              <tr>
                <td style="padding:8px 0;color:#555;font-size:14px;">Estimated Delivery</td>
                <td style="padding:8px 0;font-size:14px;">{eta}</td>
              </tr>
              """)}
            </table>
            {Btn("Track Your Order", trackUrl)}
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) OrderOutForDelivery(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");

        return ($"Your Order {orderNo} Is Out for Delivery Today 🎁", Wrap(
            "Your precious jewellery will arrive today.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Your jewellery arrives today! 🎁
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Your order is out for delivery and will reach you today.
               Please ensure someone is available to receive it.</p>
            <p style="padding:16px;background:{GoldLight};border-radius:4px;font-size:14px;">
              💡 <strong>Tip:</strong> Please inspect the package in the presence of the
              delivery person and report any visible damage immediately.
            </p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) OrderDelivered(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var shopUrl = P("shopUrl", r, "https://annapurnajewellers.com");

        return ($"Your Order {orderNo} Has Been Delivered ✅", Wrap(
            "Your order has been delivered. We hope you love it!",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Your jewellery has been delivered ✅
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>We hope your jewellery has arrived safely and you are absolutely delighted
               with your purchase. At {Brand}, every piece is crafted with love and
               dedication to our 60-year legacy.</p>
            <p>If you have any concerns about your order, please contact us within
               <strong>7 days</strong> of delivery.</p>
            {Btn("Continue Shopping", shopUrl)}
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) OrderCancelled(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var reason  = P("reason", r, "as requested");
        var refund  = P("refundAmount", r, "");

        return ($"Your Order {orderNo} Has Been Cancelled", Wrap(
            $"Order {orderNo} has been cancelled.",
            $"""
            <h2 style="margin:0 0 20px;color:#C0392B;font-size:22px;font-weight:400;">
              Order Cancelled
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Your order has been cancelled — {reason}.</p>
            {(string.IsNullOrEmpty(refund) ? "" : $"""
            <p style="padding:14px 20px;background:#FFF3F3;border-left:4px solid #C0392B;
                       border-radius:4px;font-size:14px;">
              A refund of <strong>₹{refund}</strong> will be credited to your original
              payment method within 5–7 business days.
            </p>
            """)}
            <p>We hope to serve you again soon.</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) RefundInitiated(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var amount  = P("refundAmount", r, "—");

        return ($"Refund Initiated for Order {orderNo}", Wrap(
            $"Your refund of ₹{amount} is being processed.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Refund Initiated
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>We have initiated a refund of <strong>₹{amount}</strong> for your order.</p>
            <p style="padding:14px 20px;background:{GoldLight};border-left:4px solid {Gold};
                       border-radius:4px;font-size:14px;">
              Refunds typically appear within <strong>5–7 business days</strong>, depending
              on your bank or payment provider.
            </p>
            <p>If you do not see the refund within 7 days, please contact us.</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) RefundCompleted(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var amount  = P("refundAmount", r, "—");

        return ($"Refund of ₹{amount} Completed for Order {orderNo}", Wrap(
            $"Your refund of ₹{amount} has been credited.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Refund Completed ✅
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Your refund of <strong>₹{amount}</strong> has been successfully credited
               to your original payment method.</p>
            <p>Thank you for your patience, and we hope to welcome you back soon.</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) BalancePaymentRequest(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");
        var amount  = P("balanceAmount", r, "—");
        var dueDate = P("dueDate", r, "");
        var payUrl  = P("paymentUrl", r, "#");

        return ($"Balance Payment Required for Order {orderNo}", Wrap(
            $"A balance of ₹{amount} is due for order {orderNo}.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Balance Payment Required
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Your made-to-order jewellery is ready for dispatch. A balance payment
               of <strong>₹{amount}</strong> is required to complete your order.</p>
            {(string.IsNullOrEmpty(dueDate) ? "" : $"""
            <p style="padding:12px 20px;background:#FFF3F3;border-left:4px solid #E67E22;
                       border-radius:4px;font-size:14px;">
              ⏰ Payment due by: <strong>{dueDate}</strong>
            </p>
            """)}
            {Btn("Pay Now", payUrl)}
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) VerificationPending(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var orderNo = P("orderNumber", r, "—");

        return ($"Your Order {orderNo} Is Under Review", Wrap(
            $"High-value order {orderNo} is pending verification.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Order Under Verification
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>Thank you for your order. As part of our commitment to secure transactions,
               high-value orders go through a brief verification process.</p>
            <p>Our team will contact you within <strong>24 hours</strong> to complete
               verification. Your order will be confirmed and processed once verification
               is complete.</p>
            <p>If you have questions, please call us at <strong>+91 33 2282 1234</strong>.</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) AdminNewOrderAlert(SendNotificationRequest r)
    {
        var orderNo = P("orderNumber", r, "—");
        var amount  = P("amount", r, "—");
        var customer= P("customerName", r, "—");

        return ($"[Admin] New Order Received: {orderNo}", Wrap(
            $"New order {orderNo} — ₹{amount}",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              New Order Received
            </h2>
            {OrderBadge(orderNo)}
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Customer</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{customer}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#555;font-size:14px;">Order Value</td>
                <td style="padding:8px 0;font-size:14px;font-weight:600;color:{Gold};">₹{amount}</td>
              </tr>
            </table>
            <p>Please log in to the admin panel to process this order.</p>
            """));
    }

    private static (string, string) AdminHighValueAlert(SendNotificationRequest r)
    {
        var orderNo  = P("orderNumber", r, "—");
        var amount   = P("amount", r, "—");
        var customer = P("customerName", r, "—");
        var phone    = P("customerPhone", r, "—");

        return ($"[Admin] ⚠️ High-Value Order Requires Verification: {orderNo}", Wrap(
            $"High-value order {orderNo} — ₹{amount} — awaiting verification",
            $"""
            <h2 style="margin:0 0 20px;color:#E67E22;font-size:22px;font-weight:400;">
              ⚠️ High-Value Order — Verification Required
            </h2>
            {OrderBadge(orderNo)}
            <p style="padding:14px 20px;background:#FFF3F3;border-left:4px solid #E67E22;
                       border-radius:4px;font-size:14px;">
              This order exceeds ₹2,00,000 and requires manual verification before
              processing.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Customer</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{customer}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;color:#555;font-size:14px;">Phone</td>
                <td style="padding:8px 0;border-bottom:1px solid #EEE;font-size:14px;">{phone}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#555;font-size:14px;">Order Value</td>
                <td style="padding:8px 0;font-size:14px;font-weight:600;color:{Gold};">₹{amount}</td>
              </tr>
            </table>
            <p>Please contact the customer within <strong>24 hours</strong> and confirm
               the order in the admin panel.</p>
            """));
    }

    private static (string, string) ReviewInvitation(SendNotificationRequest r)
    {
        var name      = r.RecipientName;
        var orderNo   = P("orderNumber", r, "—");
        var reviewUrl = P("reviewUrl", r, "#");

        return ($"How Was Your {Brand} Experience?", Wrap(
            "We'd love to hear about your experience.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Share Your Experience ⭐
            </h2>
            {OrderBadge(orderNo)}
            <p>Dear {name},</p>
            <p>We hope you are cherishing your jewellery from {Brand}. Your feedback
               helps us serve you and future customers better.</p>
            <p>It would mean a great deal to us if you could take a moment to share
               your experience.</p>
            {Btn("Write a Review", reviewUrl)}
            <p style="margin-top:28px;">Thank you for your continued trust,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) BackInStock(SendNotificationRequest r)
    {
        var name       = r.RecipientName;
        var product    = P("productName", r, "the item you wishlisted");
        var productUrl = P("productUrl", r, "#");

        return ($"Back in Stock: {product} 💛", Wrap(
            $"{product} is back in stock — shop now!",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Your wishlist item is back! 💛
            </h2>
            <p>Dear {name},</p>
            <p><strong>{product}</strong> that you wishlisted is back in stock.
               Quantities are limited — shop now before it's gone again.</p>
            {Btn("Shop Now", productUrl)}
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) PasswordReset(SendNotificationRequest r)
    {
        var name     = r.RecipientName;
        var resetUrl = P("resetUrl", r, "#");
        var expiry   = P("expiryMinutes", r, "30");

        return ("Reset Your Password — Annapurna Jewellers", Wrap(
            "Use the link below to reset your password.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Password Reset Request
            </h2>
            <p>Dear {name},</p>
            <p>We received a request to reset the password for your {Brand} account.
               Click the button below to set a new password.</p>
            <p style="padding:12px 20px;background:#FFF3F3;border-left:4px solid #C0392B;
                       border-radius:4px;font-size:14px;">
              ⏰ This link expires in <strong>{expiry} minutes</strong>.
            </p>
            {Btn("Reset Password", resetUrl)}
            <p style="margin-top:20px;font-size:13px;color:#888;">
              If you did not request a password reset, please ignore this email.
              Your password will not change.
            </p>
            """));
    }

    private static (string, string) EmailVerification(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var verUrl  = P("verificationUrl", r, "#");

        return ("Verify Your Email — Annapurna Jewellers", Wrap(
            "Please verify your email address to complete registration.",
            $"""
            <h2 style="margin:0 0 20px;color:{Gold};font-size:22px;font-weight:400;">
              Welcome to {Brand}!
            </h2>
            <p>Dear {name},</p>
            <p>Thank you for creating an account with us. Please verify your email
               address to complete your registration and start shopping.</p>
            {Btn("Verify Email", verUrl)}
            <p style="margin-top:20px;font-size:13px;color:#888;">
              If you did not create an account, please ignore this email.
            </p>
            """));
    }

    private static (string, string) AccountDeactivation(SendNotificationRequest r)
    {
        var name    = r.RecipientName;
        var reason  = P("reason", r, "as per your request");

        return ("Your Account Has Been Deactivated", Wrap(
            "Your Annapurna Jewellers account has been deactivated.",
            $"""
            <h2 style="margin:0 0 20px;color:#C0392B;font-size:22px;font-weight:400;">
              Account Deactivated
            </h2>
            <p>Dear {name},</p>
            <p>Your {Brand} account has been deactivated — {reason}.</p>
            <p>If you believe this is an error or wish to reactivate your account,
               please contact us at
               <a href="mailto:care@annapurnajewellers.com"
                  style="color:{Gold};">care@annapurnajewellers.com</a>
               or call <strong>+91 33 2282 1234</strong>.</p>
            <p style="margin-top:28px;">With regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }

    private static (string, string) GenericFallback(SendNotificationRequest r)
    {
        var name = r.RecipientName;
        var body = P("message", r, "Please log in to your account for details.");

        return ($"Update from {Brand}", Wrap(
            $"An update from {Brand}.",
            $"""
            <p>Dear {name},</p>
            <p>{body}</p>
            <p style="margin-top:28px;">With warm regards,<br/>
              <strong>Team {Brand}</strong></p>
            """));
    }
}
