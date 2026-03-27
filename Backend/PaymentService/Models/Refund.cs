using PaymentService.Data.Enums;

namespace PaymentService.Models
{
    public class Refund
    {
        public Guid Id { get; set; }

        public Guid PaymentId { get; set; }

        public decimal Amount { get; set; }

        public RefundStatus Status { get; set; }

        public string? GatewayRefundId { get; set; }

        public string? RequestPayload { get; set; }
        public string? ResponsePayload { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime? CompletedAt { get; set; }

        public Payment Payment { get; set; } = null!;
    }
}
