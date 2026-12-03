using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service;

public class PriceRefreshService
{
    private readonly ProductDbContext _db;

    public PriceRefreshService(ProductDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Re-calculates FinalPrice for all variants that use any purity of the given metal.
    /// Called after a gold or silver rate change.
    /// </summary>
    public async Task RefreshPricesForMetalAsync(Guid metalId)
    {
        var purityIds = await _db.MetalPurities
            .Where(p => p.MetalId == metalId)
            .Select(p => p.Id)
            .ToListAsync();

        var variants = await _db.ProductVariants
            .Where(v => purityIds.Contains(v.MetalPurityId))
            .AsTracking()
            .ToListAsync();

        foreach (var variant in variants)
        {
            variant.FinalPrice = await PriceCalculator.CalculateAsync(_db, variant);
        }

        await _db.SaveChangesAsync();
    }

    /// <summary>
    /// Re-calculates FinalPrice for all variants with any diamond component.
    /// Called after a diamond rate matrix change.
    /// </summary>
    public async Task RefreshPricesForDiamondsAsync()
    {
        // Find variant IDs that have diamonds
        var variantIdsWithDiamonds = await _db.VariantDiamonds
            .Select(d => d.ProductVariantId)
            .Distinct()
            .ToListAsync();

        var variants = await _db.ProductVariants
            .Where(v => variantIdsWithDiamonds.Contains(v.Id))
            .AsTracking()
            .ToListAsync();

        foreach (var variant in variants)
        {
            variant.FinalPrice = await PriceCalculator.CalculateAsync(_db, variant);
        }

        await _db.SaveChangesAsync();
    }

    /// <summary>
    /// Re-calculates FinalPrice for a single variant.
    /// Used by GemstoneRateService after a gemstone rate change.
    /// </summary>
    public async Task RefreshVariantPriceAsync(ProductVariant variant)
    {
        variant.FinalPrice = await PriceCalculator.CalculateAsync(_db, variant);
        await _db.SaveChangesAsync();
    }

    /// <summary>
    /// Re-calculates FinalPrice for a single specific purity (backward compat helper).
    /// </summary>
    public async Task RefreshPricesForBasePurityAsync(Guid purityId)
    {
        var purity = await _db.MetalPurities
            .Include(p => p.Metal)
            .FirstOrDefaultAsync(p => p.Id == purityId);

        if (purity == null) return;

        await RefreshPricesForMetalAsync(purity.MetalId);
    }
}
