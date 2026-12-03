namespace UserService.Models;

/// <summary>
/// MOD-15: Immutable ledger row for every points movement.
/// </summary>
public class LoyaltyTransaction
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid LoyaltyAccountId { get; set; }
    public LoyaltyAccount LoyaltyAccount { get; set; } = null!;

    public LoyaltyTxnType Type { get; set; }

    /// <summary>Positive = credit, negative = debit.</summary>
    public int Points { get; set; }

    /// <summary>Balance after this transaction.</summary>
    public int BalanceAfter { get; set; }

    /// <summary>Linked order, if applicable.</summary>
    public Guid? OrderId { get; set; }

    public string? Note { get; set; }

    /// <summary>
    /// For Expire transactions: the transaction ID that is being expired.
    /// </summary>
    public Guid? SourceTransactionId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string CreatedBy { get; set; } = "system";
}

public enum LoyaltyTxnType
{
    /// <summary>Points earned when order is delivered.</summary>
    Earn        = 0,

    /// <summary>Points spent at checkout.</summary>
    Redeem      = 1,

    /// <summary>Points reversed on order cancellation / return.</summary>
    Reverse     = 2,

    /// <summary>Points expired (unused after expiry window).</summary>
    Expire      = 3,

    /// <summary>Manual admin credit / debit.</summary>
    Adjustment  = 4,

    /// <summary>Bonus on tier upgrade or promotional grant.</summary>
    Bonus       = 5,
}
