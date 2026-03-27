namespace PaymentService.DTOs
{
    public class InitiatePaymentResponseDto
    {
        public Guid PaymentId { get; set; }
        public string PaymentReference { get; set; } = null!;
        public string PaymentUrl { get; set; } = null!;
    }
}
