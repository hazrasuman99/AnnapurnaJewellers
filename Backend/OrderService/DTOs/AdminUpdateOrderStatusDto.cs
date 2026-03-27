using OrderService.Data.Enums;

namespace OrderService.DTOs
{
    public class AdminUpdateOrderStatusDto
    {
        public OrderStatus NewStatus { get; set; }
    }
}
