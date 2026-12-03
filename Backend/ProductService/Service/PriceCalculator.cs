using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Data.Enums;
using ProductService.Models;
using ProductService.Pricing;

namespace ProductService.Service;

public static class PriceCalculator
{
    // 1 Ratti = 0.6075 carats (conversion constant per PRD MOD-16 FR-16-03)
    private const decimal RattiToCarat = 0.6075m;

    /// <summary>
    /// Fetches all live rates from DB and computes FinalPrice for a variant.
    /// Also sets PurchaseIntent based on the computed price / weight threshold.
    /// </summary>
    public static async Task<decimal> CalculateAsync(
        ProductDbContext db,
        ProductVariant variant)
    {
        // ── 1. Metal rate ─────────────────────────────────────────────────
        var marketRate = await db.MarketRates
            .Where(r => r.MetalPurityId == variant.MetalPurityId)
            .OrderByDescending(r => r.UpdatedAt)
            .FirstOrDefaultAsync()
            ?? throw new InvalidOperationException(
                $"Market rate not set for purity {variant.MetalPurityId}");

        // ── 2. Diamond components ─────────────────────────────────────────
        var diamonds = await db.VariantDiamonds
            .Where(d => d.ProductVariantId == variant.Id)
            .AsNoTracking()
            .ToListAsync();

        var diamondRates = diamonds.Count > 0
            ? await db.DiamondRates.AsNoTracking().ToListAsync()
            : [];

        var diamondInputs = diamonds.Select(d =>
        {
            var rate = diamondRates
                .Where(r => r.Cut == d.Cut && r.Color == d.Color && r.Clarity == d.Clarity)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault()
                ?? throw new InvalidOperationException(
                    $"Diamond rate not found for Cut={d.Cut}, Color={d.Color}, Clarity={d.Clarity}");

            return new DiamondInput(d.Carat, rate.RatePerCarat);
        }).ToList();

        // ── 3. Gemstone components ─────────────────────────────────────────
        var gemstones = await db.VariantGemstones
            .Where(g => g.ProductVariantId == variant.Id)
            .AsNoTracking()
            .ToListAsync();

        var gemstoneRates = gemstones.Count > 0
            ? await db.GemstoneRates.AsNoTracking().ToListAsync()
            : [];

        var gemstoneInputs = gemstones.Select(g =>
        {
            var rate = gemstoneRates
                .Where(r => r.GemstoneType == g.GemstoneType && r.Quality == g.Quality)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault()
                ?? throw new InvalidOperationException(
                    $"Gemstone rate not found for {g.GemstoneType}/{g.Quality}");

            // If rate is per Carat, convert weight from Ratti → Carat
            const decimal RattiToCarat = 0.6075m;
            var weightInRateUnit = rate.RateUnit == "Carat"
                ? g.WeightInRatti * RattiToCarat
                : g.WeightInRatti;

            return new GemstoneInput(weightInRateUnit, rate.RatePerUnit);
        }).ToList();

        // ── 4. Build PriceInput ───────────────────────────────────────────
        var input = new PriceInput
        {
            MetalWeightInGrams  = variant.WeightInGrams,
            MetalRatePerGram    = marketRate.PricePerGram,
            MakingChargePerGram = variant.MakingChargePerGram,
            WastagePercentage   = variant.WastagePercentage,
            Diamonds            = diamondInputs,
            Gemstones           = gemstoneInputs,
            GstMetalPercentage  = 3m,   // [CRITICAL] PRD MOD-13 FR-13-05
            GstMakingPercentage = 5m    // [CRITICAL] PRD MOD-13 FR-13-05
        };

        // ── 5. Compute ────────────────────────────────────────────────────
        var breakup = PriceEngine.Calculate(input);

        // ── 6. Update PurchaseIntent ──────────────────────────────────────
        variant.PurchaseIntent =
            breakup.FinalPrice >= 75_000m || variant.WeightInGrams >= 10m
                ? PurchaseIntent.ConfirmBeforeOrder
                : PurchaseIntent.Direct;

        return breakup.FinalPrice;
    }

    /// <summary>
    /// Returns the full price breakdown (not just the final price) for a variant.
    /// Used by the product detail page price-breakdown toggle.
    /// </summary>
    public static async Task<PriceBreakup> GetBreakupAsync(
        ProductDbContext db,
        ProductVariant variant)
    {
        var marketRate = await db.MarketRates
            .Where(r => r.MetalPurityId == variant.MetalPurityId)
            .OrderByDescending(r => r.UpdatedAt)
            .FirstOrDefaultAsync()
            ?? throw new InvalidOperationException(
                $"Market rate not set for purity {variant.MetalPurityId}");

        var diamonds = await db.VariantDiamonds
            .Where(d => d.ProductVariantId == variant.Id)
            .AsNoTracking()
            .ToListAsync();

        var diamondRates = diamonds.Count > 0
            ? await db.DiamondRates.AsNoTracking().ToListAsync()
            : [];

        var diamondInputs = diamonds.Select(d =>
        {
            var rate = diamondRates
                .Where(r => r.Cut == d.Cut && r.Color == d.Color && r.Clarity == d.Clarity)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault()
                ?? throw new InvalidOperationException(
                    $"Diamond rate not found for Cut={d.Cut}");

            return new DiamondInput(d.Carat, rate.RatePerCarat);
        }).ToList();

        // Gemstones
        var gemstones = await db.VariantGemstones
            .Where(g => g.ProductVariantId == variant.Id)
            .AsNoTracking()
            .ToListAsync();

        var gemstoneRates = gemstones.Count > 0
            ? await db.GemstoneRates.AsNoTracking().ToListAsync()
            : [];

        var gemstoneInputs = gemstones.Select(g =>
        {
            var rate = gemstoneRates
                .Where(r => r.GemstoneType == g.GemstoneType && r.Quality == g.Quality)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault()
                ?? throw new InvalidOperationException(
                    $"Gemstone rate not found for {g.GemstoneType}/{g.Quality}");

            const decimal RattiToCarat = 0.6075m;
            var weight = rate.RateUnit == "Carat"
                ? g.WeightInRatti * RattiToCarat
                : g.WeightInRatti;

            return new GemstoneInput(weight, rate.RatePerUnit);
        }).ToList();

        return PriceEngine.Calculate(new PriceInput
        {
            MetalWeightInGrams  = variant.WeightInGrams,
            MetalRatePerGram    = marketRate.PricePerGram,
            MakingChargePerGram = variant.MakingChargePerGram,
            WastagePercentage   = variant.WastagePercentage,
            Diamonds            = diamondInputs,
            Gemstones           = gemstoneInputs,
            GstMetalPercentage  = 3m,
            GstMakingPercentage = 5m
        });
    }

    /// <summary>
    /// Synchronous shim — kept for the existing variant-create endpoint.
    /// Uses synchronous EF queries (acceptable at save time, not in hot path).
    /// </summary>
    [Obsolete("Prefer CalculateAsync. This shim exists for backward compat.")]
    public static decimal Calculate(ProductDbContext db, ProductVariant variant)
    {
        var marketRate = db.MarketRates
            .Where(r => r.MetalPurityId == variant.MetalPurityId)
            .OrderByDescending(r => r.UpdatedAt)
            .FirstOrDefault()
            ?? throw new InvalidOperationException(
                $"Market rate not set for purity {variant.MetalPurityId}");

        var diamonds = db.VariantDiamonds
            .Where(d => d.ProductVariantId == variant.Id)
            .AsNoTracking()
            .ToList();

        var diamondRates = db.DiamondRates.AsNoTracking().ToList();

        var diamondInputs = diamonds.Select(d =>
        {
            var rate = diamondRates
                .Where(r => r.Cut == d.Cut && r.Color == d.Color && r.Clarity == d.Clarity)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault()
                ?? throw new InvalidOperationException($"Diamond rate not found");

            return new DiamondInput(d.Carat, rate.RatePerCarat);
        }).ToList();

        var breakup = PriceEngine.Calculate(new PriceInput
        {
            MetalWeightInGrams  = variant.WeightInGrams,
            MetalRatePerGram    = marketRate.PricePerGram,
            MakingChargePerGram = variant.MakingChargePerGram,
            WastagePercentage   = variant.WastagePercentage,
            Diamonds            = diamondInputs,
            GstMetalPercentage  = 3m,
            GstMakingPercentage = 5m
        });

        variant.PurchaseIntent =
            breakup.FinalPrice >= 75_000m || variant.WeightInGrams >= 10m
                ? PurchaseIntent.ConfirmBeforeOrder
                : PurchaseIntent.Direct;

        return breakup.FinalPrice;
    }
}
