using ProductService.Models;

namespace ProductService.Service
{
    public static class PriceCalculator
    {
        public static decimal Calculate(ProductVariant variant, MarketRate marketRate)
        {
            var metalCost =
                variant.WeightInGrams * marketRate.PricePerGram;

            var makingCharge =
                variant.WeightInGrams * variant.MakingChargePerGram;

            return metalCost + makingCharge;
        }
    }

}
