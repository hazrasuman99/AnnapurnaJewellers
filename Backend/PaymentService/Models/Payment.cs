using PaymentService.Data.Enums;

namespace PaymentService.Models
{
    public class Payment
    {
        public Guid Id { get; set; }

        public Guid UserId { get; set; }
        public Guid OrderId { get; set; }   // VALUE ONLY, NO FK

        public string PaymentReference { get; set; } = null!;

        public PaymentMethod Method { get; set; }
        public PaymentProvider Provider { get; set; }

        public decimal Amount { get; set; }

        public PaymentStatus Status { get; set; }

        public string? GatewayPaymentId { get; set; }
        public string? GatewayOrderId { get; set; }

        public string? RequestPayload { get; set; }
        public string? ResponsePayload { get; set; }
        public DateTime? RetryAllowedUntil { get; set; }
        public int RetryCount { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public DateTime? PaidAt { get; set; }
    }
}
