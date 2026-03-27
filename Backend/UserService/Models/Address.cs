namespace UserService.Models
{
    public class Address
    {
        public Guid Id { get; set; }

        public Guid UserId { get; set; }

        // User-friendly label
        // e.g. Home, Office, Parents
        public string Label { get; set; } = null!;

        // Person receiving the jewellery
        public string RecipientName { get; set; } = null!;
        public string RecipientPhone { get; set; } = null!;

        // Address lines
        public string AddressLine1 { get; set; } = null!;
        public string? AddressLine2 { get; set; }

        public string City { get; set; } = null!;
        public string State { get; set; } = null!;
        public string PostalCode { get; set; } = null!;
        public string Country { get; set; } = "India";

        // Usage flags
        public bool IsDefaultShipping { get; set; }
        public bool IsDefaultBilling { get; set; }

        public DateTime CreatedAt { get; set; }

        // Navigation
        public User User { get; set; } = null!;
    }

}
