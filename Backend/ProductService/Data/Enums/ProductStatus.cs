namespace ProductService.Data.Enums;

/// <summary>
/// PRD MOD-19: 7 lifecycle statuses that gate what appears in the shop.
///
/// Shop visibility rules:
///   DRAFT        → not visible in shop at all
///   AVAILABLE    → fully visible, add to cart enabled
///   MADE_TO_ORDER → visible, "Made to Order" badge, different CTA flow
///   LOW_STOCK    → visible, "Only a few left" badge, cart enabled
///   OUT_OF_STOCK → visible, "Notify Me" button, no cart
///   COMING_SOON  → visible teaser, no cart, "Notify Me" button
///   DISCONTINUED → not visible in shop (admin-only view)
/// </summary>
public enum ProductStatus
{
    Draft        = 0,
    Available    = 1,
    MadeToOrder  = 2,
    LowStock     = 3,
    OutOfStock   = 4,
    ComingSoon   = 5,
    Discontinued = 6
}
