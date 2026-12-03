using ProductService.Data.Enums;

namespace ProductService.Service;

/// <summary>
/// PRD MOD-19: Encapsulates all product lifecycle status rules.
/// Single source of truth for shop visibility, cart eligibility, and badge text.
/// </summary>
public static class ProductStatusService
{
    /// <summary>Statuses visible to shop customers.</summary>
    public static readonly ProductStatus[] ShopVisibleStatuses =
    [
        ProductStatus.Available,
        ProductStatus.MadeToOrder,
        ProductStatus.LowStock,
        ProductStatus.OutOfStock,
        ProductStatus.ComingSoon
    ];

    /// <summary>Statuses that allow adding to cart.</summary>
    public static readonly ProductStatus[] CartEligibleStatuses =
    [
        ProductStatus.Available,
        ProductStatus.MadeToOrder,
        ProductStatus.LowStock
    ];

    public static bool IsShopVisible(ProductStatus status)
        => ShopVisibleStatuses.Contains(status);

    public static bool CanAddToCart(ProductStatus status)
        => CartEligibleStatuses.Contains(status);

    public static bool ShowNotifyMe(ProductStatus status)
        => status is ProductStatus.OutOfStock or ProductStatus.ComingSoon;

    /// <summary>
    /// Returns the customer-facing badge text for a status.
    /// null means no badge to show (normal Available state).
    /// </summary>
    public static string? GetBadge(ProductStatus status) => status switch
    {
        ProductStatus.MadeToOrder  => "Made to Order",
        ProductStatus.LowStock     => "Only a few left",
        ProductStatus.OutOfStock   => "Out of Stock",
        ProductStatus.ComingSoon   => "Coming Soon",
        ProductStatus.Draft        => null,
        ProductStatus.Available    => null,
        ProductStatus.Discontinued => null,
        _ => null
    };

    /// <summary>Human-readable status name for API responses.</summary>
    public static string ToApiString(ProductStatus status) => status switch
    {
        ProductStatus.Draft        => "DRAFT",
        ProductStatus.Available    => "AVAILABLE",
        ProductStatus.MadeToOrder  => "MADE_TO_ORDER",
        ProductStatus.LowStock     => "LOW_STOCK",
        ProductStatus.OutOfStock   => "OUT_OF_STOCK",
        ProductStatus.ComingSoon   => "COMING_SOON",
        ProductStatus.Discontinued => "DISCONTINUED",
        _ => status.ToString().ToUpper()
    };

    /// <summary>Parse an API string back to enum.</summary>
    public static ProductStatus? FromApiString(string? s) => s?.ToUpper() switch
    {
        "DRAFT"          => ProductStatus.Draft,
        "AVAILABLE"      => ProductStatus.Available,
        "MADE_TO_ORDER"  => ProductStatus.MadeToOrder,
        "LOW_STOCK"      => ProductStatus.LowStock,
        "OUT_OF_STOCK"   => ProductStatus.OutOfStock,
        "COMING_SOON"    => ProductStatus.ComingSoon,
        "DISCONTINUED"   => ProductStatus.Discontinued,
        _ => null
    };
}
