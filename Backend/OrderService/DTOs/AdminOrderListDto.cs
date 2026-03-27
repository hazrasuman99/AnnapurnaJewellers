namespace OrderService.DTOs
{
    public class AdminOrderListDto
    {
        public Guid OrderId { get; set; }
        public string OrderNumber { get; set; } = null!;
        public Guid UserId { get; set; }

        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = null!;

        public bool IsExchangeOrder { get; set; }

        public DateTime CreatedAt { get; set; }
    }
}
