namespace ProductService.Models;

/// <summary>
/// MOD-16: Customer review + rating for a product.
/// One published review per (UserId, ProductId) pair enforced by unique index.
/// </summary>
public class Review
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    /// <summary>Reviewer's user ID (from UserService).</summary>
    public Guid UserId { get; set; }

    /// <summary>Display name snapshot at time of review (denormalised).</summary>
    public string ReviewerName { get; set; } = string.Empty;

    /// <summary>1–5 star rating.</summary>
    public int Rating { get; set; }

    public string? Title { get; set; }
    public string? Body { get; set; }

    /// <summary>Verified purchase: order ID that links this review.</summary>
    public Guid? OrderId { get; set; }
    public bool IsVerifiedPurchase { get; set; } = false;

    public ReviewStatus Status { get; set; } = ReviewStatus.Pending;

    /// <summary>Admin note on approve / reject.</summary>
    public string? ModerationNote { get; set; }
    public string? ModeratedBy { get; set; }
    public DateTime? ModeratedAt { get; set; }

    /// <summary>Upvotes from other customers ("Was this helpful?").</summary>
    public int HelpfulVotes { get; set; } = 0;

    /// <summary>JSON array of image/video URLs uploaded with this review.</summary>
    public string? MediaUrlsJson { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ReviewHelpfulVote> HelpfulVoteRecords { get; set; } = new List<ReviewHelpfulVote>();

    // MOD-25 extensions
    public ReviewReply?               Reply   { get; set; }
    public ICollection<ReviewReport>  Reports { get; set; } = new List<ReviewReport>();
}

public enum ReviewStatus
{
    /// <summary>Awaiting admin moderation.</summary>
    Pending   = 0,

    /// <summary>Live and visible to all users.</summary>
    Approved  = 1,

    /// <summary>Rejected by admin — not shown.</summary>
    Rejected  = 2,

    /// <summary>Soft-deleted by user or admin.</summary>
    Deleted   = 3,
}

/// <summary>
/// MOD-16: Tracks which users voted a review "helpful" (prevents duplicate votes).
/// </summary>
public class ReviewHelpfulVote
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ReviewId { get; set; }
    public Review Review { get; set; } = null!;

    public Guid UserId { get; set; }
    public DateTime VotedAt { get; set; } = DateTime.UtcNow;
}
