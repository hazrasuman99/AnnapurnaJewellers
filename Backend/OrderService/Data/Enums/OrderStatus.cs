namespace OrderService.Data.Enums
{
    public enum OrderStatus
    {
        Created = 0,
        PendingConfirmation = 1,
        PendingCODConfirmation = 2,
        PaymentPending = 3,
        Paid = 4,
        Processing = 5,
        Shipped = 6,
        Delivered = 7,
        Cancelled = 8,
        RefundInitiated = 9,
        Refunded = 10,
        PaymentFailed = 11,
        InTransit = 12
    }

}
