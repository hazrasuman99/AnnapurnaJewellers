namespace PaymentService.DTOs
{
    public class CreatePaymentDto
    {
        public Guid OrderId { get; set; }
        public decimal Amount { get; set; }
        public string Method { get; set; } = null!;
        public string Provider { get; set; } = null!;
    }
}
