namespace PaymentService.DTOs
{
    public class PaymentWebhookDto
    {
        public string GatewayPaymentId { get; set; } = null!;
        public Guid OrderId { get; set; }
        public string Status { get; set; } = null!; // success | failed
    }

}
