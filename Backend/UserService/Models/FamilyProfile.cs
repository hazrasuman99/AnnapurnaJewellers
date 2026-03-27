using UserService.Data.Enums;

namespace UserService.Models
{
    public class FamilyProfile
    {
        public Guid Id { get; set; }

        public Guid UserId { get; set; }

        public string Label { get; set; } = null!;
        // e.g. "Mom", "Wife", "Self"

        public Gender Gender { get; set; } = Gender.Unknown;

        public Relationship Relationship { get; set; } = Relationship.Other;

        public DateTime? DateOfBirth { get; set; }

        // Jewellery-specific data
        public decimal? RingSize { get; set; }
        public decimal? BangleSize { get; set; }

        public JewelleryPreference JewelleryPreferences { get; set; }
            = JewelleryPreference.None;

        public string? Notes { get; set; }

        public DateTime CreatedAt { get; set; }

        // Navigation
        public User User { get; set; } = null!;
    }


}
