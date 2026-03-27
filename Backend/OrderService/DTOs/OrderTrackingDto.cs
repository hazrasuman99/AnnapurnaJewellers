using OrderService.Data.Enums;

namespace OrderService.DTOs
{
    public class OrderTrackingDto
    {
        public Guid OrderId { get; set; }
        public string OrderNumber { get; set; } = null!;
        public OrderStatus CurrentStatus { get; set; }
        public DateTime CreatedAt { get; set; }

        public DeliveryPromiseDto DeliveryPromise { get; set; } = null!;
        public List<OrderStatusStepDto> Timeline { get; set; } = new();
    }
}
