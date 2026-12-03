using OrderService.Data.Enums;
using OrderService.DTOs;

namespace OrderService.Services
{
    /// <summary>
    /// PRD MOD-10 FR-10-10: Customer-facing timeline showing the main fulfilment stages.
    /// Only the happy-path statuses are shown; cancellation / return handled separately.
    /// </summary>
    public static class OrderTimelineBuilder
    {
        private static readonly OrderStatus[] TimelineOrder =
        {
            OrderStatus.PaymentPending,
            OrderStatus.Confirmed,
            OrderStatus.Processing,
            OrderStatus.ReadyToShip,
            OrderStatus.Shipped,
            OrderStatus.OutForDelivery,
            OrderStatus.Delivered
        };

        public static List<OrderStatusStepDto> Build(OrderStatus current)
        {
            return TimelineOrder.Select(status => new OrderStatusStepDto
            {
                Status    = status,
                Completed = status <= current
            }).ToList();
        }
    }
}
