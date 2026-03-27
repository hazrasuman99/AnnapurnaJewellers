namespace OrderService.DTOs
{
    public class RefundRequestDto
    {
        public string Reason { get; set; } = null!;
        public string? Notes { get; set; }
    }
}
