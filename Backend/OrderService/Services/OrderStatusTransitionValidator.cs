using OrderService.Data.Enums;

namespace OrderService.Services
{
    public static class OrderStatusTransitionValidator
    {
        // Statuses admin can always cancel from (unless already terminal)
        private static readonly HashSet<OrderStatus> CancellableStatuses = new()
        {
            OrderStatus.Created,
            OrderStatus.PendingConfirmation,
            OrderStatus.PendingCODConfirmation,
            OrderStatus.PaymentPending,
            OrderStatus.PaymentFailed,
            OrderStatus.Processing,   // admin may cancel before dispatch
        };

        private static readonly Dictionary<OrderStatus, OrderStatus[]> Allowed =
            new()
            {
                // ── Standard online flow ──────────────────────────────────────
                { OrderStatus.PaymentPending,          new[] { OrderStatus.Paid, OrderStatus.PaymentFailed, OrderStatus.Cancelled } },
                { OrderStatus.PaymentFailed,           new[] { OrderStatus.PaymentPending, OrderStatus.Cancelled } },   // payment retry
                { OrderStatus.Paid,                    new[] { OrderStatus.Processing, OrderStatus.Cancelled } },
                { OrderStatus.Processing,              new[] { OrderStatus.Shipped, OrderStatus.Cancelled } },
                { OrderStatus.Shipped,                 new[] { OrderStatus.Delivered } },

                // ── COD flow ─────────────────────────────────────────────────
                // Admin calls to confirm COD → moves to Processing
                { OrderStatus.PendingCODConfirmation,  new[] { OrderStatus.Processing, OrderStatus.Cancelled } },

                // ── Design-confirmation flow ──────────────────────────────────
                // Admin confirms design → customer gets payment link
                { OrderStatus.PendingConfirmation,     new[] { OrderStatus.PaymentPending, OrderStatus.Cancelled } },

                // ── Refund ───────────────────────────────────────────────────
                { OrderStatus.Refunded,                Array.Empty<OrderStatus>() }, // terminal
                { OrderStatus.Delivered,               Array.Empty<OrderStatus>() }, // terminal
                { OrderStatus.Cancelled,               Array.Empty<OrderStatus>() }, // terminal
            };

        public static bool CanTransition(OrderStatus from, OrderStatus to)
        {
            return Allowed.TryGetValue(from, out var allowedNext)
                   && allowedNext.Contains(to);
        }
    }
}
