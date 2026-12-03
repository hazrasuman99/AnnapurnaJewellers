namespace CartService.Models;

/// <summary>
/// PRD MOD-07: A shopping cart.
/// Can be a guest cart (UserId null, keyed by SessionId) or a user cart.
/// Guest carts are merged into the user cart on login.
/// </summary>
public class Cart
{
    public Guid Id { get; set; }

    /// <summary>Null for guest carts. Set on login/register.</summary>
    public Guid? UserId { get; set; }

    /// <summary>
    /// Browser-generated UUID stored in localStorage.
    /// Used to identify guest carts and to merge them on login.
    /// </summary>
    public string SessionId { get; set; } = null!;

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<CartItem> Items { get; set; } = new List<CartItem>();
}
