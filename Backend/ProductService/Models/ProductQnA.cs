namespace ProductService.Models;

/// <summary>
/// MOD-25: Customer question about a product.
/// Any logged-in user can ask; admin or other customers can answer.
/// </summary>
public class ProductQuestion
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public Guid AskedByUserId { get; set; }
    public string AskerName    { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public QuestionStatus Status { get; set; } = QuestionStatus.Open;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ProductAnswer> Answers { get; set; } = new List<ProductAnswer>();
}

public enum QuestionStatus
{
    Open    = 0,  // Awaiting answer
    Answered= 1,  // At least one answer exists
    Closed  = 2,  // Admin-closed (duplicate / off-topic)
}

/// <summary>
/// MOD-25: Answer to a product question.
/// Can come from admin (IsFromAdmin=true) or another customer.
/// </summary>
public class ProductAnswer
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid QuestionId { get; set; }
    public ProductQuestion Question { get; set; } = null!;

    public Guid AnsweredByUserId { get; set; }
    public string AnswererName   { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    /// <summary>Admin-authored answers get a badge on the front-end.</summary>
    public bool IsFromAdmin { get; set; } = false;

    /// <summary>Upvotes from customers ("This helped me").</summary>
    public int HelpfulVotes { get; set; } = 0;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
