using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service;

/// <summary>
/// Manages gemstone rates (Ruby, Emerald, Pearl, etc.) per type+quality.
/// Mirrors DiamondRateService. Rate unit is Ratti by default.
/// </summary>
public class GemstoneRateService
{
    private readonly ProductDbContext _db;
    private readonly PriceRefreshService _refresh;

    public GemstoneRateService(ProductDbContext db, PriceRefreshService refresh)
    {
        _db = db;
        _refresh = refresh;
    }

    /// <summary>
    /// Upsert a gemstone rate for a type+quality pair.
    /// After saving, refreshes prices for all variants containing this gemstone type.
    /// </summary>
    public async Task UpsertRateAsync(
        string gemstoneType,
        string quality,
        decimal ratePerUnit,
        string rateUnit = "Ratti")
    {
        gemstoneType = gemstoneType.Trim();
        quality      = quality.Trim();

        var existing = await _db.GemstoneRates
            .FirstOrDefaultAsync(r =>
                r.GemstoneType == gemstoneType &&
                r.Quality == quality);

        if (existing == null)
        {
            _db.GemstoneRates.Add(new GemstoneRate
            {
                Id           = Guid.NewGuid(),
                GemstoneType = gemstoneType,
                Quality      = quality,
                RatePerUnit  = ratePerUnit,
                RateUnit     = rateUnit,
                UpdatedAt    = DateTime.UtcNow
            });
        }
        else
        {
            existing.RatePerUnit = ratePerUnit;
            existing.RateUnit    = rateUnit;
            existing.UpdatedAt   = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        // Refresh prices for all variants that contain this gemstone type
        var affectedVariantIds = await _db.VariantGemstones
            .Where(g => g.GemstoneType == gemstoneType && g.Quality == quality)
            .Select(g => g.ProductVariantId)
            .Distinct()
            .ToListAsync();

        foreach (var variantId in affectedVariantIds)
        {
            var variant = await _db.ProductVariants.FindAsync(variantId);
            if (variant != null)
                await _refresh.RefreshVariantPriceAsync(variant);
        }
    }

    public async Task<List<GemstoneRate>> GetAllRatesAsync()
    {
        return await _db.GemstoneRates
            .OrderBy(r => r.GemstoneType)
            .ThenBy(r => r.Quality)
            .ToListAsync();
    }
}
