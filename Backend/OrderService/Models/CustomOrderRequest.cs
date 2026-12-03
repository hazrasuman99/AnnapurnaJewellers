namespace OrderService.Models;

/// <summary>
/// MOD-21: Bespoke / custom jewellery request lifecycle.
///
/// Flow:
///   Customer submits brief (Draft → Submitted)
///   Admin reviews, may ask questions (UnderReview → PendingCustomerInput)
///   Admin prepares quote (Quoted)
///   Customer accepts/rejects (QuoteAccepted / QuoteRejected)
///   Admin marks advance paid (AdvancePaid)
///   Craftwork begins (InProduction)
///   Jewel complete (ReadyForApproval → ApprovedByCustomer)
///   Converted to a regular Order (Fulfilled) or cancelled (Cancelled)
/// </summary>
public class CustomOrderRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Human-readable reference, e.g. CUS-2026-00042.</summary>
    public string RequestNumber { get; set; } = string.Empty;

    public Guid UserId { get; set; }

    // ── Customer snapshot ─────────────────────────────────────────────────
    public string CustomerName  { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;

    // ── Design brief ──────────────────────────────────────────────────────
    public string JewelleryType  { get; set; } = string.Empty;  // Ring / Necklace / Bangle…
    public string MetalPreference { get; set; } = string.Empty; // "22K Yellow Gold"
    public string? StonePreference { get; set; }                 // "Diamond, Round, 0.5ct"
    public decimal? ApproxWeightGrams { get; set; }
    public string? DesignDescription { get; set; }

    /// <summary>JSON array of reference image URLs uploaded by customer.</summary>
    public string? ReferenceImagesJson { get; set; }

    /// <summary>Customer's budget range in INR, free text ("₹50,000 – ₹75,000").</summary>
    public string? BudgetRange { get; set; }

    public string? OccasionNote { get; set; }  // "Anniversary — 15 Nov"
    public DateTime? RequiredByDate { get; set; }

    // ── Workflow status ───────────────────────────────────────────────────
    public CustomOrderStatus Status { get; set; } = CustomOrderStatus.Draft;

    // ── Quote ─────────────────────────────────────────────────────────────
    public decimal? QuotedAmount { get; set; }
    public decimal? AdvanceAmount { get; set; }       // typically 50% of quote
    public decimal? BalanceAmount { get; set; }       // = Quoted - Advance
    public string? QuoteNotes { get; set; }
    public DateTime? QuotedAt { get; set; }
    public DateTime? QuoteValidUntil { get; set; }
    public string? QuotedBy { get; set; }

    public DateTime? QuoteRespondedAt { get; set; }
    public string? QuoteRejectionReason { get; set; }

    // ── Production ────────────────────────────────────────────────────────
    public DateTime? ProductionStartedAt { get; set; }
    public DateTime? EstimatedCompletionDate { get; set; }
    public string? ProductionNotes { get; set; }

    /// <summary>JSON array of WIP photo URLs shared with customer.</summary>
    public string? WipPhotosJson { get; set; }

    // ── Approval & fulfilment ─────────────────────────────────────────────
    public DateTime? ReadyAt { get; set; }
    public DateTime? CustomerApprovedAt { get; set; }
    public string? CustomerApprovalNote { get; set; }

    /// <summary>Linked standard Order created on fulfilment.</summary>
    public Guid? FulfilledOrderId { get; set; }
    public DateTime? FulfilledAt { get; set; }

    // ── Cancellation ──────────────────────────────────────────────────────
    public string? CancellationReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancelledBy { get; set; }

    // ── Admin ─────────────────────────────────────────────────────────────
    public string? AssignedTo { get; set; }   // admin user ID handling this request
    public string? InternalNotes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<CustomOrderMessage> Messages { get; set; } = new List<CustomOrderMessage>();
    public ICollection<CustomOrderStatusHistory> StatusHistory { get; set; } = new List<CustomOrderStatusHistory>();
}

public enum CustomOrderStatus
{
    Draft                = 0,   // Customer saved but not submitted
    Submitted            = 1,   // Customer submitted; awaiting admin review
    UnderReview          = 2,   // Admin reviewing the brief
    PendingCustomerInput = 3,   // Admin asked a question; waiting for customer
    Quoted               = 4,   // Quote sent to customer
    QuoteAccepted        = 5,   // Customer accepted quote
    QuoteRejected        = 6,   // Customer rejected quote
    AdvancePaid          = 7,   // Advance payment received
    InProduction         = 8,   // Craftwork in progress
    ReadyForApproval     = 9,   // Jewel complete; shared with customer
    ApprovedByCustomer   = 10,  // Customer approved final piece
    Fulfilled            = 11,  // Converted to Order; balance collected
    Cancelled            = 12,
}

/// <summary>
/// MOD-21: Threaded conversation between customer and admin on a custom request.
/// </summary>
public class CustomOrderMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid CustomOrderRequestId { get; set; }
    public CustomOrderRequest CustomOrderRequest { get; set; } = null!;

    public MessageSender Sender { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;

    /// <summary>JSON array of attachment URLs.</summary>
    public string? AttachmentsJson { get; set; }

    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}

public enum MessageSender { Customer = 0, Admin = 1 }

/// <summary>
/// MOD-21: Immutable audit trail of status transitions.
/// </summary>
public class CustomOrderStatusHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid CustomOrderRequestId { get; set; }
    public CustomOrderRequest CustomOrderRequest { get; set; } = null!;

    public CustomOrderStatus FromStatus { get; set; }
    public CustomOrderStatus ToStatus   { get; set; }
    public string? Note { get; set; }
    public string ChangedBy { get; set; } = "system";
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
}
