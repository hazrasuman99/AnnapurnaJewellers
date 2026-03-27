namespace PaymentService.DTOs
{
    public class InitiatePaymentDto
    {
        public Guid OrderId { get; set; }
        public decimal Amount { get; set; }
        public string Method { get; set; } = null!;
    }
}
