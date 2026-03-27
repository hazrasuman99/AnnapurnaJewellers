using ProductService.Data;
using ProductService.Models;
using ProductService.Pricing;
using ProductService.Data.Enums;
using Microsoft.EntityFrameworkCore;

namespace ProductService.Service
{
    public static class PriceCalculator
    {
        public static decimal Calculate(
            ProductDbContext db,
            ProductVariant variant)
        {
            // ===============================
            // 1️⃣ Fetch latest metal market rate
            // ===============================
            var marketRate = db.MarketRates
                .Where(r => r.MetalPurityId == variant.MetalPurityId)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault();

            if (marketRate == null)
                throw new Exception(
                    $"Market rate not set for purity {variant.MetalPurityId}");

            // ===============================
            // 2️⃣ Fetch diamonds for this variant
            // ===============================
            var diamonds = db.VariantDiamonds
                .Where(d => d.ProductVariantId == variant.Id)
                .AsNoTracking()
                .ToList();

            // ===============================
            // 3️⃣ Fetch diamond rates (latest snapshot)
            // ===============================
            var diamondRates = db.DiamondRates
                .AsNoTracking()
                .ToList();

            // ===============================
            // 4️⃣ Build diamond inputs for PriceEngine
            // ===============================
            var diamondInputs = diamonds.Select(d =>
            {
                var rate = diamondRates
                    .Where(r =>
                        r.Cut == d.Cut &&
                        r.Color == d.Color &&
                        r.Clarity == d.Clarity)
                    .OrderByDescending(r => r.UpdatedAt)
                    .FirstOrDefault();

                if (rate == null)
                {
                    throw new Exception(
                        $"Diamond rate not found for Cut={d.Cut}, Color={d.Color}, Clarity={d.Clarity}");
                }

                return new DiamondInput(
                    d.Carat,
                    rate.RatePerCarat
                );
            }).ToList();

            // ===============================
            // 5️⃣ Build PriceEngine input
            // ===============================
            var input = new PriceInput
            {
                MetalWeightInGrams = variant.WeightInGrams,
                MetalRatePerGram = marketRate.PricePerGram,

                MakingChargePerGram = variant.MakingChargePerGram,

                WastagePercentage = 0,
                Diamonds = diamondInputs,
                GstPercentage = 3
            };

            // ===============================
            // 6️⃣ Delegate all math to PriceEngine
            // ===============================
            var breakup = PriceEngine.Calculate(input);

            // ===============================
            // 7️⃣ BUSINESS-DRIVEN PURCHASE INTENT
            // ===============================
            // Rule is CENTRALIZED here — FE never guesses
            variant.PurchaseIntent =
                breakup.FinalPrice >= 75000 || variant.WeightInGrams >= 10
                    ? PurchaseIntent.ConfirmBeforeOrder
                    : PurchaseIntent.Direct;

            // ===============================
            // 8️⃣ Return final calculated price
            // ===============================
            return breakup.FinalPrice;
        }
    }
}
