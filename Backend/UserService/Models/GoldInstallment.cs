namespace UserService.Models;

/// <summary>
/// MOD-15: One monthly instalment payment against a GoldSavingsScheme.
/// Each row is immutable once created; adjustments are handled via the scheme itself.
/// </summary>
public class GoldInstallment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid SchemeId { get; set; }
    public GoldSavingsScheme Scheme { get; set; } = null!;

    /// <summary>1-based sequence number within the scheme.</summary>
    public int InstallmentNumber { get; set; }

    /// <summary>Amount paid in INR for this instalment.</summary>
    public decimal AmountPaid { get; set; }

    /// <summary>Gold rate (₹/gram) at the time of this payment.</summary>
    public decimal GoldRateAtPayment { get; set; }

    /// <summary>Weight credited = AmountPaid / GoldRateAtPayment (grams).</summary>
    public decimal WeightCreditedGrams { get; set; }

    public DateTime DueDate { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;

    /// <summary>Payment gateway reference / UPI transaction ID / receipt number.</summary>
    public string? PaymentReference { get; set; }

    public InstallmentPaymentMode PaymentMode { get; set; } = InstallmentPaymentMode.Online;

    public string? Note { get; set; }
}

public enum InstallmentPaymentMode
{
    Online  = 0,  // UPI / card via payment gateway
    Manual  = 1,  // Admin-recorded cash / NEFT
}
