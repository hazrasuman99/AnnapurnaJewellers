using OrderService.Data.Enums;

namespace OrderService.Services
{
    public static class OrderStatusTransitionValidator
    {
        private static readonly Dictionary<OrderStatus, OrderStatus[]> Allowed =
            new()
            {
                { OrderStatus.Paid,        new[] { OrderStatus.Processing } },
                { OrderStatus.Processing,  new[] { OrderStatus.Shipped } },
                { OrderStatus.Shipped,     new[] { OrderStatus.Delivered } }
            };

        public static bool CanTransition(OrderStatus from, OrderStatus to)
        {
            return Allowed.TryGetValue(from, out var allowedNext)
                   && allowedNext.Contains(to);
        }
    }
}
