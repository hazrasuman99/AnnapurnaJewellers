namespace ProductService.Pricing;

public static class PriceEngine
{
    public static PriceBreakup Calculate(PriceInput input)
    {
        // 1️⃣ Metal base
        var metalBase =
            input.MetalWeightInGrams * input.MetalRatePerGram;

        // 2️⃣ Wastage (on metal only)
        var wastageCost =
            metalBase * (input.WastagePercentage / 100m);

        // 3️⃣ Diamond total
        var diamondTotal =
            input.Diamonds.Sum(d => d.Carat * d.RatePerCarat);

        // 4️⃣ Making charges
        var makingCharge =
            input.MetalWeightInGrams * input.MakingChargePerGram;

        // 5️⃣ Subtotal
        var subTotal =
            metalBase + wastageCost + diamondTotal + makingCharge;

        // 6️⃣ GST
        var gst =
            subTotal * (input.GstPercentage / 100m);

        // 7️⃣ Final
        var final =
            Math.Round(subTotal + gst, 2);

        return new PriceBreakup
        {
            MetalCost = metalBase,
            WastageCost = wastageCost,
            DiamondCost = diamondTotal,
            MakingCharge = makingCharge,
            SubTotal = subTotal,
            Gst = gst,
            FinalPrice = final,
            Components =
            [
                new("Metal", metalBase),
                new("Wastage", wastageCost),
                new("Diamonds", diamondTotal),
                new("Making", makingCharge),
                new("GST", gst)
            ]
        };
    }
}
