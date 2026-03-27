using OrderService.Data.Enums;
using OrderService.DTOs;

namespace OrderService.Services
{
    public static class OrderTimelineBuilder
    {
        private static readonly OrderStatus[] TimelineOrder =
        {
            OrderStatus.Created,
            OrderStatus.PaymentPending,
            OrderStatus.Paid,
            OrderStatus.Processing,
            OrderStatus.Shipped,
            OrderStatus.Delivered
        };

        public static List<OrderStatusStepDto> Build(OrderStatus current)
        {
            return TimelineOrder.Select(status => new OrderStatusStepDto
            {
                Status = status,
                Completed = status <= current
            }).ToList();
        }
    }
}
