namespace OrderService.Models
{
    public class OrderAdminNote
    {
        public Guid Id { get; set; }

        public Guid OrderId { get; set; }

        public string Note { get; set; } = null!;

        public string CreatedBy { get; set; } = null!; // Admin email / name

        public DateTime CreatedAt { get; set; }

        // Navigation
        public Order Order { get; set; } = null!;
    }
}
