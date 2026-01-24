namespace UserService.Models
{
    public class SiteConfig
    {
        public Guid Id { get; set; }
        public required string ExperienceMode { get; set; }
        public required DateTime UpdatedAt { get; set; }
    }
}
