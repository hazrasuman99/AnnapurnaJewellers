namespace PaymentService.DTOs
{
    public class AdminPaymentListDto
    {
        public Guid PaymentId { get; set; }
        public string PaymentReference { get; set; } = null!;

        public Guid OrderId { get; set; }

        public string Method { get; set; } = null!;
        public string Provider { get; set; } = null!;

        public decimal Amount { get; set; }

        public string Status { get; set; } = null!;

        public DateTime CreatedAt { get; set; }
        public DateTime? PaidAt { get; set; }
    }
}
