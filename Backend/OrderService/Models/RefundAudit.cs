namespace OrderService.Models
{
    public class RefundAudit
    {
        public Guid Id { get; set; }
        public Guid OrderId { get; set; }

        public string Reason { get; set; } = null!;
        public string? Notes { get; set; }

        public string ActionBy { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
    }
}
