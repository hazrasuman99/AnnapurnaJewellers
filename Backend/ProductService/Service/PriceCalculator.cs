using ProductService.Data;
using ProductService.Models;
using Microsoft.EntityFrameworkCore;

namespace ProductService.Service
{
    public static class PriceCalculator
    {
        public static decimal Calculate(
            ProductDbContext db,
            ProductVariant variant)
        {
            // 1️⃣ Get latest market rate for the variant's purity
            var marketRate = db.MarketRates
                .Where(r => r.MetalPurityId == variant.MetalPurityId)
                .OrderByDescending(r => r.UpdatedAt)
                .FirstOrDefault();

            if (marketRate == null)
                throw new Exception(
                    $"Market rate not set for purity {variant.MetalPurityId}");

            // 2️⃣ Metal cost
            var metalCost =
                variant.WeightInGrams * marketRate.PricePerGram;

            // 3️⃣ Making charge (per gram)
            var makingCharge =
                variant.WeightInGrams * variant.MakingChargePerGram;

            // 4️⃣ Raw total
            var total = Math.Round(metalCost + makingCharge, 2);

            // Custom rounding logic
            var decimalPart = total - Math.Floor(total);

            if (decimalPart >= 0.50m)
            {
                total = Math.Ceiling(total); // round up to next rupee
            }
            else if (decimalPart < 0.50m)
            {
                total = Math.Floor(total); // drop paisa
            }
            // else == 0.50 → keep as is

            return total;
        }
    }
}
