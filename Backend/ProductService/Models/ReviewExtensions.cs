namespace ProductService.Models;

/// <summary>
/// MOD-25: Store reply to a customer review (admin/seller response).
/// One review → at most one store reply.
/// </summary>
public class ReviewReply
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ReviewId { get; set; }
    public Review Review { get; set; } = null!;

    public string Body { get; set; } = string.Empty;

    /// <summary>Display name shown to customers, e.g. "Annapurna Jewellers Team".</summary>
    public string ReplierName { get; set; } = "Annapurna Jewellers";

    public string RepliedBy { get; set; } = string.Empty;  // admin user id

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// MOD-25: Customer report flagging a review as spam, fake, or inappropriate.
/// Accumulate reports; admin reviews queue and can reject the review.
/// </summary>
public class ReviewReport
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ReviewId { get; set; }
    public Review Review { get; set; } = null!;

    public Guid ReportedByUserId { get; set; }

    public ReviewReportReason Reason { get; set; }

    public string? Details { get; set; }

    public bool Resolved { get; set; } = false;
    public string? ResolvedBy { get; set; }
    public DateTime? ResolvedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum ReviewReportReason
{
    Spam          = 0,
    FakeReview    = 1,
    Inappropriate = 2,
    WrongProduct  = 3,
    Other         = 4,
}
