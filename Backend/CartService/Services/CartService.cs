using CartService.Data;
using CartService.DTOs;
using CartService.Models;
using Microsoft.EntityFrameworkCore;

namespace CartService.Services;

public class CartPriceService
{
    private readonly CartDbContext _db;
    private readonly IHttpClientFactory _http;
    private const int PriceLockMinutes = 15;

    public CartPriceService(CartDbContext db, IHttpClientFactory http)
    {
        _db = db;
        _http = http;
    }

    // ── Get or create cart ────────────────────────────────────────────────────

    public async Task<Cart> GetOrCreateCartAsync(string sessionId, Guid? userId)
    {
        Cart? cart = null;

        // Signed-in shoppers only ever get their own cart. (Falling back to a session cart could hand
        // them someone else's: callers without an X-Session-Id header all share the session "unknown".)
        if (userId.HasValue)
        {
            cart = await _db.Carts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.UserId == userId);
            sessionId = $"user:{userId}";
        }
        else if (sessionId != "unknown")
        {
            cart = await _db.Carts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.SessionId == sessionId && c.UserId == null);
        }

        // A guest with no session id: hand back an empty, unsaved cart instead of creating rows on every call
        if (cart == null && !userId.HasValue && sessionId == "unknown")
            return new Cart { Id = Guid.Empty, SessionId = sessionId, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };

        if (cart == null)
        {
            cart = new Cart
            {
                Id        = Guid.NewGuid(),
                SessionId = sessionId,
                UserId    = userId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _db.Carts.Add(cart);
            await _db.SaveChangesAsync();
        }
        else if (userId.HasValue && cart.UserId == null)
        {
            // Promote guest cart to user cart
            cart.UserId    = userId;
            cart.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        return cart;
    }

    // ── Add item ──────────────────────────────────────────────────────────────

    public async Task<CartItem> AddItemAsync(Cart cart, AddToCartRequest req)
    {
        // Fetch live price snapshot from ProductService
        var snapshot = await FetchPriceSnapshotAsync(req.ProductVariantId)
            ?? throw new InvalidOperationException(
                "Could not fetch product price. Please try again.");

        if (!snapshot.IsAvailable)
            throw new InvalidOperationException(
                "This product is not available for purchase.");

        // If item already in cart, increment quantity
        var existing = cart.Items
            .FirstOrDefault(i => i.ProductVariantId == req.ProductVariantId);

        if (existing != null)
        {
            existing.Quantity           += req.Quantity;
            existing.LockedPrice         = snapshot.FinalPrice; // refresh lock
            existing.PriceLockExpiresAt  = DateTime.UtcNow.AddMinutes(PriceLockMinutes);
            await _db.SaveChangesAsync();
            return existing;
        }

        var item = new CartItem
        {
            Id                 = Guid.NewGuid(),
            CartId             = cart.Id,
            ProductVariantId   = req.ProductVariantId,
            ProductName        = snapshot.ProductName,
            PurityName         = snapshot.PurityName,
            ImageUrl           = snapshot.ImageUrl,
            Quantity           = req.Quantity,
            LockedPrice        = snapshot.FinalPrice,
            PriceLockExpiresAt = DateTime.UtcNow.AddMinutes(PriceLockMinutes),
            AddedAt            = DateTime.UtcNow
        };

        _db.CartItems.Add(item);
        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return item;
    }

    // ── Update quantity ───────────────────────────────────────────────────────

    public async Task<CartItem?> UpdateItemAsync(Guid cartId, Guid itemId, int quantity)
    {
        var item = await _db.CartItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.CartId == cartId);

        if (item == null) return null;

        if (quantity <= 0)
        {
            _db.CartItems.Remove(item);
            await _db.SaveChangesAsync();
            return null;
        }

        item.Quantity = quantity;
        await _db.SaveChangesAsync();
        return item;
    }

    // ── Remove item ───────────────────────────────────────────────────────────

    public async Task<bool> RemoveItemAsync(Guid cartId, Guid itemId)
    {
        var item = await _db.CartItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.CartId == cartId);

        if (item == null) return false;

        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();
        return true;
    }

    // ── Clear cart ────────────────────────────────────────────────────────────

    public async Task ClearCartAsync(Guid cartId)
    {
        var items = await _db.CartItems
            .Where(i => i.CartId == cartId)
            .ToListAsync();

        _db.CartItems.RemoveRange(items);
        await _db.SaveChangesAsync();
    }

    // ── Merge guest cart into user cart (PRD MOD-07) ─────────────────────────

    public async Task MergeAsync(string guestSessionId, Guid userId)
    {
        var guestCart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.SessionId == guestSessionId && c.UserId == null);

        if (guestCart == null || !guestCart.Items.Any())
            return;

        var userCart = await _db.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (userCart == null)
        {
            // Simply claim the guest cart
            guestCart.UserId    = userId;
            guestCart.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return;
        }

        // Merge: for each guest item, add to user cart (or bump quantity if already there)
        foreach (var guestItem in guestCart.Items)
        {
            var userItem = userCart.Items
                .FirstOrDefault(i => i.ProductVariantId == guestItem.ProductVariantId);

            if (userItem != null)
            {
                userItem.Quantity += guestItem.Quantity;
                // Refresh price lock with the more recent (guest) lock
                if (guestItem.LockedPrice != userItem.LockedPrice)
                {
                    userItem.LockedPrice        = guestItem.LockedPrice;
                    userItem.PriceLockExpiresAt = DateTime.UtcNow.AddMinutes(PriceLockMinutes);
                }
            }
            else
            {
                guestItem.CartId = userCart.Id;
                // Refresh lock on merge
                guestItem.PriceLockExpiresAt = DateTime.UtcNow.AddMinutes(PriceLockMinutes);
            }
        }

        // Delete guest cart (items re-parented or merged)
        _db.Carts.Remove(guestCart);
        userCart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    // ── Build CartDto with live prices + GST ──────────────────────────────────

    public async Task<CartDto> BuildCartDtoAsync(Cart cart)
    {
        var now = DateTime.UtcNow;
        var itemDtos = new List<CartItemDto>();

        foreach (var item in cart.Items)
        {
            // Try to fetch live price from ProductService for comparison
            var snapshot = await FetchPriceSnapshotAsync(item.ProductVariantId);

            var lockExpired = item.PriceLockExpiresAt < now;
            var secondsLeft = lockExpired ? 0
                : (int)(item.PriceLockExpiresAt - now).TotalSeconds;

            // Refresh expired lock with live price
            if (lockExpired && snapshot != null)
            {
                item.LockedPrice        = snapshot.FinalPrice;
                item.PriceLockExpiresAt = now.AddMinutes(PriceLockMinutes);
                lockExpired  = false;
                secondsLeft  = PriceLockMinutes * 60;
            }

            itemDtos.Add(new CartItemDto
            {
                CartItemId            = item.Id,
                ProductVariantId      = item.ProductVariantId,
                ProductId             = snapshot?.ProductId,
                ProductName           = snapshot?.ProductName ?? item.ProductName,
                PurityName            = snapshot?.PurityName ?? item.PurityName,
                MetalName             = snapshot?.MetalName,
                Purity                = snapshot?.Purity,
                WeightInGrams         = snapshot?.WeightInGrams,
                PurchaseIntent        = snapshot?.PurchaseIntent,
                UnitGstMetal          = snapshot?.GstMetal ?? 0m,
                UnitGstMaking         = snapshot?.GstMaking ?? 0m,
                ImageUrl              = item.ImageUrl ?? snapshot?.ImageUrl,
                Quantity              = item.Quantity,
                LockedPrice           = item.LockedPrice,
                LineTotal             = item.LockedPrice * item.Quantity,
                PriceLockExpiresAt    = item.PriceLockExpiresAt,
                PriceLockExpired      = lockExpired,
                PriceLockSecondsRemaining = secondsLeft,
                LivePrice             = snapshot?.FinalPrice,
                PriceChanged          = snapshot != null &&
                                        snapshot.FinalPrice != item.LockedPrice,
                GstMetal              = (snapshot?.GstMetal ?? 0m) * item.Quantity,
                GstMaking             = (snapshot?.GstMaking ?? 0m) * item.Quantity,
                TotalGst              = (snapshot?.TotalGst ?? 0m) * item.Quantity
            });
        }

        await _db.SaveChangesAsync(); // persist any lock refreshes

        var subTotal   = itemDtos.Sum(i => i.LineTotal);
        var totalGst   = itemDtos.Sum(i => i.TotalGst);

        return new CartDto
        {
            CartId           = cart.Id,
            Items            = itemDtos,
            SubTotal         = subTotal,
            TotalGst         = totalGst,
            GrandTotal       = subTotal + totalGst,
            HasExpiredPrices = itemDtos.Any(i => i.PriceLockExpired),
            ItemCount        = itemDtos.Sum(i => i.Quantity)
        };
    }

    // ── Internal: call ProductService for a price+GST snapshot ───────────────

    private async Task<VariantPriceSnapshot?> FetchPriceSnapshotAsync(Guid variantId)
    {
        try
        {
            var client = _http.CreateClient("ProductService");
            var resp   = await client.GetAsync(
                $"/api/internal/variants/{variantId}");

            if (!resp.IsSuccessStatusCode) return null;

            var snap = await resp.Content
                .ReadFromJsonAsync<VariantSnapshotFromProduct>();

            if (snap == null) return null;

            // Reconstruct GST from the snapshot price fields
            // ProductService's /api/internal/variants returns FinalPrice + MakingCharge + MetalRate
            // We call price-breakdown separately to get itemised GST
            var breakupResp = await client.GetAsync(
                $"/api/products/{snap.ProductId}/price-breakdown?variantId={variantId}");

            decimal gstMetal = 0, gstMaking = 0, totalGst = 0;
            decimal? livePrice = null;
            if (breakupResp.IsSuccessStatusCode)
            {
                var b = await breakupResp.Content
                    .ReadFromJsonAsync<PriceBreakupResponse>();
                if (b != null)
                {
                    gstMetal  = b.GstMetal;
                    gstMaking = b.GstMaking;
                    totalGst  = b.TotalGst;
                    if (b.FinalPrice > 0) livePrice = b.FinalPrice; // today's rate, as the product page shows
                }
            }

            return new VariantPriceSnapshot
            {
                VariantId   = snap.VariantId,
                ProductName = snap.ProductName,
                PurityName  = string.IsNullOrEmpty(snap.PurityName) ? snap.MetalType : $"{snap.MetalType} {snap.PurityName}",
                ImageUrl    = snap.PrimaryImageUrl,
                ProductId   = snap.ProductId,
                MetalName   = snap.MetalType,
                Purity      = snap.PurityName ?? "",
                WeightInGrams  = snap.WeightInGrams,
                PurchaseIntent = snap.PurchaseIntent,
                FinalPrice  = livePrice ?? snap.FinalPrice,
                GstMetal    = gstMetal,
                GstMaking   = gstMaking,
                TotalGst    = totalGst,
                IsAvailable = snap.PurchaseIntent >= 0
            };
        }
        catch
        {
            return null;
        }
    }

    // ── Minimal model matching ProductService internal response ───────────────
    private record VariantSnapshotFromProduct(
        Guid   VariantId,
        Guid   ProductId,
        string ProductName,
        string MetalType,
        string JewelleryType,
        decimal FinalPrice,
        int    PurchaseIntent,
        decimal WeightInGrams = 0,
        string? PurityName = null,
        string? PrimaryImageUrl = null
    );

    private record PriceBreakupResponse(
        decimal GstMetal,
        decimal GstMaking,
        decimal TotalGst,
        decimal FinalPrice = 0
    );
}
