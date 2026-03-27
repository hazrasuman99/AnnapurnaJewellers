namespace UserService.Models;

public class User
{
    public Guid Id { get; set; }

    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;

    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }

    // Auth
    public string Password { get; set; } = string.Empty;
    public string AuthProvider { get; set; } = "Local";
    public string Role { get; set; } = "Customer";

    public bool IsEmailVerified { get; set; }
    public bool IsMobileVerified { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime? EmailVerifiedAt { get; set; }

    // Navigation
    public ICollection<FamilyProfile> FamilyProfiles { get; set; } = new List<FamilyProfile>();
    public ICollection<Address> Addresses { get; set; } = new List<Address>();
}