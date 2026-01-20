using ProductService.Models;

namespace ProductService.Service
{
    public static class PriceCalculator
    {
        public static decimal Calculate(ProductVariant productVariant, Metal metal)
        {
            var metalCost = productVariant.WeightInGrams * metal.PricePerGram;

            var makingCharge = productVariant.WeightInGrams * productVariant.MakingChargePerGram;

            return metalCost + makingCharge;
        }
    }
}
