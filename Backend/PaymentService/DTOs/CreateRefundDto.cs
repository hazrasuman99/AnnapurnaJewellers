namespace PaymentService.DTOs;

public class CreateRefundDto
{
    public Guid OrderId { get; set; }
    public decimal Amount { get; set; }
    public string Reason { get; set; } = null!;
}
