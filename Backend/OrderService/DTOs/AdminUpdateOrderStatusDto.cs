using OrderService.Data.Enums;

namespace OrderService.DTOs
{
    public class AdminUpdateOrderStatusDto
    {
        public OrderStatus NewStatus { get; set; }

        /// <summary>Optional note stored in status history (required for Cancelled).</summary>
        public string? Note { get; set; }
    }
}
