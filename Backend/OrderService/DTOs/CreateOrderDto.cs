namespace OrderService.DTOs;

public class CreateOrderDto
{
    public Guid ShippingAddressId { get; set; }
    public Guid BillingAddressId { get; set; }
    public List<CreateOrderItemDto> Items { get; set; } = [];
}
