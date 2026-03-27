namespace PaymentService.DTOs
{
    public class OrderPayableDto
    {
        public Guid OrderId { get; set; }
        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = null!;
    }

}
