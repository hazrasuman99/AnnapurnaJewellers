namespace OrderService.DTOs
{
    public class InitiatePaymentRequestDto
    {
        public string Method { get; set; } = "UPI";     // UPI / Card / NetBanking
        public string Provider { get; set; } = "Razorpay";
    }
}
