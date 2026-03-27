namespace ProductService.DTOs
{
    public class ProductListItemDto
    {
        public Guid ProductId { get; set; }
        public string Name { get; set; } = "";
        public string Category { get; set; } = "";

        public string PrimaryImageUrl { get; set; } = "";

        public decimal StartingPrice { get; set; }
    }
}
