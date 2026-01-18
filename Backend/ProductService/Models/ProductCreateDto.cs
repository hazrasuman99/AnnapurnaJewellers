namespace ProductService.Models
{
    public class ProductCreateDto
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public string Category { get; set; }
        public decimal Price { get; set; }
        public IFormFile Image { get; set; }
    }
}
