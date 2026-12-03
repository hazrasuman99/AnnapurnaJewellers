namespace OrderService.Data.Enums
{
    /// <summary>
    /// PRD MOD-10 FR-10-10: 14-status order lifecycle.
    /// Values kept backward-compatible where possible; new statuses appended.
    /// </summary>
    public enum OrderStatus
    {
        // ── Payment phase ────────────────────────────────────────────────────
        PaymentPending        = 0,  // Order initiated, awaiting payment
        VerificationPending   = 1,  // Payment received, order ≥ ₹2L threshold — manual review

        // ── Fulfilment phase ─────────────────────────────────────────────────
        Confirmed             = 2,  // Payment confirmed + verified (or auto-approved)
        Processing            = 3,  // Admin marks production started
        ReadyToShip           = 4,  // Admin marks ready for dispatch
        Shipped               = 5,  // Tracking ID entered by admin
        OutForDelivery        = 6,  // Courier update received
        Delivered             = 7,  // Delivery confirmed

        // ── Returns phase ────────────────────────────────────────────────────
        ReturnRequested       = 8,  // Customer initiates return
        ReturnApproved        = 9,  // Admin approves return
        ReturnPicked          = 10, // Courier picks up return

        // ── Refund phase ─────────────────────────────────────────────────────
        RefundInitiated       = 11, // Admin initiates refund post return
        Refunded              = 12, // Gateway confirms refund

        // ── Cancellation ─────────────────────────────────────────────────────
        Cancelled             = 13, // Order cancelled (pre-dispatch)

        // ── Legacy / COD (kept for backward compat) ──────────────────────────
        PendingCODConfirmation = 14,
        PendingConfirmation    = 15,
        PaymentFailed          = 16,
        Paid                   = 17
    }
}
