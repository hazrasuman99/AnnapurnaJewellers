namespace OrderService.DTOs
{
    public class DeliveryPromiseDto
    {
        public DateTime From { get; set; }
        public DateTime To { get; set; }
        public string Basis { get; set; } = null!;
    }
}
