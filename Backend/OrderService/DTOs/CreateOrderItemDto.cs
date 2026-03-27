namespace OrderService.DTOs
{
    public class CreateOrderItemDto
    {
        public Guid ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal ClientUnitPrice { get; set; }
    }
}
