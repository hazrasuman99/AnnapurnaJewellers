namespace OrderService.DTOs
{
    public class CreateOrderRequestDto
    {
        public List<CreateOrderItemDto> Items { get; set; } = new();
        public Guid ShippingAddressId { get; set; }
        public Guid BillingAddressId { get; set; }
        public string PaymentMethod { get; set; } = "UPI";
        // UPI | Card | NetBanking | COD

        /// <summary>MOD-14: Optional coupon code to apply at checkout.</summary>
        public string? CouponCode { get; set; }
    }
}
