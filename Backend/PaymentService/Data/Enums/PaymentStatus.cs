namespace PaymentService.Data.Enums
{
    public enum PaymentStatus
    {
        Created = 0,     // Payment intent created (not yet paid)
        Pending = 1,     // Razorpay order created, waiting for payment
        Success = 2,     // Payment captured & verified
        Failed = 3,      // Payment attempt failed
        Cancelled = 4,   // User closed / expired
        Refunded = 5
    }
}
