namespace PaymentService.DTOs
{
    public class PaymentRetryLinkDto
    {
        public string RetryToken { get; set; } = null!;
        public DateTime ExpiresAt { get; set; }
    }

}
