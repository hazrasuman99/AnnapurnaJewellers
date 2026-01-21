namespace ProductService.Models
{
    public class Metal
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = ""; //Gold, Silver, Diamond

        public ICollection<MetalPurity> Purities { get; set; } = new List<MetalPurity>();
    }
}
