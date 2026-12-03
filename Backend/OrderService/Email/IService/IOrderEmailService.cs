using OrderService.Models;

namespace OrderService.Email.IService;

/// <summary>
/// Sends transactional emails for order lifecycle events.
/// All methods are fire-and-forget safe — they swallow exceptions and log them
/// so a failed email never crashes the calling endpoint.
/// </summary>
public interface IOrderEmailService
{
    /// <summary>Order placed (all initial states: PaymentPending, COD, PendingConfirmation).</summary>
    Task SendOrderConfirmationAsync(Order order, string customerEmail, string customerName);

    /// <summary>Payment received and confirmed.</summary>
    Task SendPaymentConfirmedAsync(Order order, string customerEmail, string customerName);

    /// <summary>Admin confirmed the custom design; payment link now sent to customer.</summary>
    Task SendDesignConfirmedAsync(Order order, string customerEmail, string customerName);

    /// <summary>Admin confirmed COD order; item is now being prepared.</summary>
    Task SendCodConfirmedAsync(Order order, string customerEmail, string customerName);

    /// <summary>Order dispatched — with optional tracking ID.</summary>
    Task SendShippedAsync(Order order, string customerEmail, string customerName, string? trackingId = null);

    /// <summary>Order delivered.</summary>
    Task SendDeliveredAsync(Order order, string customerEmail, string customerName);

    /// <summary>Order cancelled (by customer or admin).</summary>
    Task SendCancelledAsync(Order order, string customerEmail, string customerName, string? reason = null);

    /// <summary>Refund has been initiated.</summary>
    Task SendRefundInitiatedAsync(Order order, string customerEmail, string customerName);

    /// <summary>MOD-11: Refund has been completed by payment gateway.</summary>
    Task SendRefundCompletedAsync(Order order, string customerEmail, string customerName);

    /// <summary>MOD-11: Return request approved — pickup instructions.</summary>
    Task SendReturnApprovedAsync(Order order, string customerEmail, string customerName);
}
