namespace PaymentService.DTOs;

/// <summary>
/// PRD MOD-09: Request body for POST /api/payments/initiate
/// Called by the frontend immediately after /api/checkout/place-order
/// to open the Razorpay checkout modal.
/// </summary>
public class InitiatePaymentRequestDto
{
    /// <summary>OrderId returned by /api/checkout/place-order</summary>
    public Guid OrderId { get; set; }

    /// <summary>UPI | Card | NetBanking | Wallet — NOT COD (use /api/payments/cod)</summary>
    public string Method { get; set; } = "UPI";
}

/// <summary>
/// Response: everything the Razorpay frontend SDK needs to open the checkout modal.
/// </summary>
public class InitiatePaymentResultDto
{
    public Guid PaymentId { get; set; }             // our internal Payment.Id
    public string RazorpayOrderId { get; set; } = ""; // rzp_... order id
    public decimal Amount { get; set; }              // in ₹ (not paise)
    public string Currency { get; set; } = "INR";
    public string RazorpayKeyId { get; set; } = ""; // public key for SDK
    public string PaymentReference { get; set; } = ""; // our internal ref
    public DateTime ExpiresAt { get; set; }          // 15 min from now
}

/// <summary>
/// PRD MOD-09: COD payment — no Razorpay order needed.
/// Creates a Pending COD Payment record; admin confirms later.
/// </summary>
public class CreateCodPaymentDto
{
    public Guid OrderId { get; set; }
}

/// <summary>
/// PRD MOD-09: Retry request — creates a fresh Razorpay order for a failed payment.
/// </summary>
public class RetryPaymentDto
{
    /// <summary>Optional override — keep same method if omitted.</summary>
    public string? Method { get; set; }
}

/// <summary>
/// PRD MOD-09: Payment status response for GET /api/payments/{paymentId}/status
/// </summary>
public class PaymentStatusDto
{
    public Guid PaymentId { get; set; }
    public Guid OrderId { get; set; }
    public string Status { get; set; } = "";         // Created|Pending|Success|Failed|Cancelled
    public string Method { get; set; } = "";
    public decimal Amount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? PaidAt { get; set; }
    public int RetryCount { get; set; }
    public bool CanRetry { get; set; }
}
