namespace OrderService.DTOs;

public class CreateOrderResponseDto
{
    public Guid OrderId { get; set; }
    public string OrderNumber { get; set; } = null!;
    public decimal TotalAmount { get; set; }
}
