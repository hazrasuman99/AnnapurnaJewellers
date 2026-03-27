using OrderService.Data.Enums;

namespace OrderService.DTOs
{
    public class OrderStatusStepDto
    {
        public OrderStatus Status { get; set; }
        public bool Completed { get; set; }
    }
}
