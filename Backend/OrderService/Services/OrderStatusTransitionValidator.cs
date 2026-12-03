using OrderService.Data.Enums;

namespace OrderService.Services
{
    /// <summary>
    /// PRD MOD-10 FR-10-10: Valid status transitions for the 14-status lifecycle.
    /// Only admin transitions are validated here; customer cancel/return
    /// endpoints enforce their own rules directly.
    /// </summary>
    public static class OrderStatusTransitionValidator
    {
        private static readonly Dictionary<OrderStatus, OrderStatus[]> Allowed = new()
        {
            // ── Payment → verification / fulfillment ──────────────────────────
            { OrderStatus.PaymentPending,       [ OrderStatus.Confirmed, OrderStatus.PaymentFailed, OrderStatus.Cancelled ] },
            { OrderStatus.VerificationPending,  [ OrderStatus.Confirmed, OrderStatus.Cancelled ] },  // ≥₹2L manual review
            { OrderStatus.PaymentFailed,        [ OrderStatus.PaymentPending, OrderStatus.Cancelled ] },

            // ── Fulfillment ───────────────────────────────────────────────────
            { OrderStatus.Confirmed,            [ OrderStatus.Processing, OrderStatus.Cancelled ] },
            { OrderStatus.Processing,           [ OrderStatus.ReadyToShip, OrderStatus.Cancelled ] },
            { OrderStatus.ReadyToShip,          [ OrderStatus.Shipped ] },   // shipping endpoint handles this
            { OrderStatus.Shipped,              [ OrderStatus.OutForDelivery, OrderStatus.Delivered ] },
            { OrderStatus.OutForDelivery,       [ OrderStatus.Delivered ] },

            // ── Returns / refund ──────────────────────────────────────────────
            { OrderStatus.Delivered,            [ OrderStatus.ReturnRequested ] },
            { OrderStatus.ReturnRequested,      [ OrderStatus.ReturnApproved, OrderStatus.Confirmed ] }, // Confirmed = admin rejects return
            { OrderStatus.ReturnApproved,       [ OrderStatus.ReturnPicked ] },
            { OrderStatus.ReturnPicked,         [ OrderStatus.RefundInitiated ] },
            { OrderStatus.RefundInitiated,      [ OrderStatus.Refunded ] },

            // ── Terminal ──────────────────────────────────────────────────────
            { OrderStatus.Refunded,             [] },
            { OrderStatus.Cancelled,            [] },

            // ── Legacy / COD (backward compat) ───────────────────────────────
            { OrderStatus.PendingCODConfirmation, [ OrderStatus.Confirmed, OrderStatus.Cancelled ] },
            { OrderStatus.PendingConfirmation,    [ OrderStatus.PaymentPending, OrderStatus.Cancelled ] },
            { OrderStatus.Paid,                   [ OrderStatus.Processing, OrderStatus.Cancelled ] },  // legacy Paid status
        };

        public static bool CanTransition(OrderStatus from, OrderStatus to)
        {
            return Allowed.TryGetValue(from, out var allowedNext)
                   && allowedNext.Contains(to);
        }
    }
}
