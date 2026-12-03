using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Service;

public class MarketRateService
{
    private readonly ProductDbContext _db;

    public MarketRateService(ProductDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Updates the rate for a specific metal purity.
    /// For Gold: also derives and updates all other gold purities from 24K.
    /// Always logs a RateHistory row for audit.
    /// Returns a large-change warning flag when the new rate differs by >10%.
    /// </summary>
    public async Task<RateUpdateResult> UpdateRateAsync(
        Guid metalPurityId,
        decimal newPricePerGram,
        string changedBy = "admin")
    {
        var purity = await _db.MetalPurities
            .Include(p => p.Metal)
            .FirstOrDefaultAsync(p => p.Id == metalPurityId)
            ?? throw new InvalidOperationException("Metal purity not found");

        // ── current rate (for history & warning) ──────────────────────────
        var currentRate = await _db.MarketRates
            .FirstOrDefaultAsync(r => r.MetalPurityId == metalPurityId);

        decimal? previousRate = currentRate?.PricePerGram;

        // ── 10% large-change warning ──────────────────────────────────────
        bool largeChange = false;
        if (previousRate.HasValue && previousRate.Value > 0)
        {
            var changePct = Math.Abs((newPricePerGram - previousRate.Value) / previousRate.Value * 100m);
            largeChange = changePct > 10m;
        }

        // ── For Gold: derive all purities from 24K input ──────────────────
        if (purity.Metal.Name == "Gold")
        {
            // Find the 24K purity to use as reference base
            var allPurities = await _db.MetalPurities
                .Where(p => p.MetalId == purity.MetalId)
                .ToListAsync();

            // Determine base rate: if caller is passing 24K → use directly.
            // If passing another purity (e.g. 22K), back-derive to 24K first.
            decimal rate24k = purity.PurityFactor == 1.0m
                ? newPricePerGram
                : newPricePerGram / purity.PurityFactor;

            foreach (var p in allPurities)
            {
                var derivedPrice = Math.Round(rate24k * p.PurityFactor, 2);
                await UpsertRateWithHistoryAsync(p.Id, derivedPrice, changedBy);
            }
        }
        else
        {
            // Silver and others: set directly
            await UpsertRateWithHistoryAsync(metalPurityId, newPricePerGram, changedBy);
        }

        await _db.SaveChangesAsync();

        return new RateUpdateResult
        {
            LargeChangeWarning = largeChange,
            PreviousRate = previousRate,
            NewRate = newPricePerGram,
            PurityName = purity.Name,
            MetalName = purity.Metal.Name,
            MetalId = purity.MetalId
        };
    }

    private async Task UpsertRateWithHistoryAsync(
        Guid metalPurityId,
        decimal newRate,
        string changedBy)
    {
        var existing = await _db.MarketRates
            .FirstOrDefaultAsync(r => r.MetalPurityId == metalPurityId);

        decimal? previousRate = existing?.PricePerGram;

        if (existing == null)
        {
            existing = new MarketRate
            {
                Id = Guid.NewGuid(),
                MetalPurityId = metalPurityId,
                PricePerGram = newRate,
                UpdatedAt = DateTime.UtcNow
            };
            _db.MarketRates.Add(existing);
        }
        else
        {
            existing.PricePerGram = newRate;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        // Always log history (even if same rate — for audit completeness)
        _db.RateHistories.Add(new RateHistory
        {
            Id = Guid.NewGuid(),
            MetalPurityId = metalPurityId,
            PreviousRate = previousRate,
            NewRate = newRate,
            ChangedBy = changedBy,
            ChangedAt = DateTime.UtcNow
        });
    }

    /// <summary>
    /// Returns all metal purities with their current rate and recent history.
    /// Used by the Rate Centre admin view and the Gold Rate Today public page.
    /// </summary>
    public async Task<List<RateSummary>> GetAllRatesAsync(int historyDays = 30)
    {
        var since = DateTime.UtcNow.AddDays(-historyDays);

        var purities = await _db.MetalPurities
            .Include(p => p.Metal)
            .ToListAsync();

        var rates = await _db.MarketRates.ToListAsync();

        var history = await _db.RateHistories
            .Where(h => h.ChangedAt >= since)
            .OrderByDescending(h => h.ChangedAt)
            .ToListAsync();

        return purities.Select(p =>
        {
            var currentRate = rates.FirstOrDefault(r => r.MetalPurityId == p.Id);
            var purityHistory = history
                .Where(h => h.MetalPurityId == p.Id)
                .Take(30)
                .Select(h => new RateHistoryEntry
                {
                    Rate = h.NewRate,
                    PreviousRate = h.PreviousRate,
                    ChangedBy = h.ChangedBy,
                    ChangedAt = h.ChangedAt
                })
                .ToList();

            return new RateSummary
            {
                MetalPurityId = p.Id,
                MetalName = p.Metal.Name,
                PurityName = p.Name,
                PurityFactor = p.PurityFactor,
                CurrentRate = currentRate?.PricePerGram,
                LastUpdatedAt = currentRate?.UpdatedAt,
                RecentHistory = purityHistory
            };
        }).ToList();
    }
}

// ──────────────────────────── DTOs ────────────────────────────

public class RateUpdateResult
{
    public bool LargeChangeWarning { get; set; }
    public decimal? PreviousRate { get; set; }
    public decimal NewRate { get; set; }
    public string PurityName { get; set; } = "";
    public string MetalName { get; set; } = "";
    public Guid MetalId { get; set; }
}

public class RateSummary
{
    public Guid MetalPurityId { get; set; }
    public string MetalName { get; set; } = "";
    public string PurityName { get; set; } = "";
    public decimal PurityFactor { get; set; }
    public decimal? CurrentRate { get; set; }
    public DateTime? LastUpdatedAt { get; set; }
    public List<RateHistoryEntry> RecentHistory { get; set; } = [];
}

public class RateHistoryEntry
{
    public decimal Rate { get; set; }
    public decimal? PreviousRate { get; set; }
    public string ChangedBy { get; set; } = "";
    public DateTime ChangedAt { get; set; }
}
