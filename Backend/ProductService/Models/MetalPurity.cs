namespace ProductService.Models
{
    public class MetalPurity
    {
        public Guid Id { get; set; }

        public Guid MetalId { get; set; }
        public Metal Metal { get; set; }

        public string Name { get; set; } = ""; // 24K, 22K, 18K

        // Relative purity
        public decimal PurityFactor { get; set; }
        // 24K = 1.0
        // 22K = 0.916
        // 18K = 0.75
    }

}
