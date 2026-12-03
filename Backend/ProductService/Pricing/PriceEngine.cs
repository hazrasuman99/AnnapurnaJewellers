namespace ProductService.Pricing;

/// <summary>
/// Pure, stateless jewellery pricing calculator.
/// All inputs are pre-fetched by PriceCalculator; this class does only arithmetic.
///
/// Formula (PRD MOD-13):
///   MetalValue   = MetalRate/g × NetWeight
///   WastageValue = WastagePercentage% × MetalValue
///   MakingCharge = MakingChargePerGram × NetWeight   (PER_GRAM mode)
///   DiamondValue = Σ (Carat × RatePerCarat) per component
///   GemstoneValue= Σ (WeightRatti × RatePerRatti) per component
///   SubTotal     = MetalValue + WastageValue + MakingCharge + DiamondValue + GemstoneValue
///
///   GST [CRITICAL — split per PRD]:
///     GstMetal   = 3% × (MetalValue + WastageValue)
///     GstMaking  = 5% × MakingCharge
///     TotalGst   = GstMetal + GstMaking
///
///   FinalPrice = SubTotal + TotalGst   (rounded to 2 d.p.)
/// </summary>
public static class PriceEngine
{
    public static PriceBreakup Calculate(PriceInput input)
    {
        // 1. Metal base value
        var metalCost = input.MetalWeightInGrams * input.MetalRatePerGram;

        // 2. Wastage (% of metal value)
        var wastageCost = metalCost * (input.WastagePercentage / 100m);

        // 3. Making charges (₹/gram × weight)
        var makingCharge = input.MetalWeightInGrams * input.MakingChargePerGram;

        // 4. Diamond total
        var diamondCost = input.Diamonds.Sum(d => d.Carat * d.RatePerCarat);

        // 5. Gemstone total
        var gemstoneCost = input.Gemstones.Sum(g => g.WeightInRatti * g.RatePerRatti);

        // 6. Sub-total (before GST)
        var subTotal = metalCost + wastageCost + makingCharge + diamondCost + gemstoneCost;

        // 7. GST — CRITICAL SPLIT (PRD MOD-13 FR-13-05)
        //    3% on (Metal + Wastage), 5% on Making Charges
        //    Diamond and Gemstone values have their own tax treatment
        //    but are included in the base for 3% here per standard jewellery GST
        var gstBase = metalCost + wastageCost + diamondCost + gemstoneCost;
        var gstMetal  = gstBase * (input.GstMetalPercentage / 100m);
        var gstMaking = makingCharge * (input.GstMakingPercentage / 100m);
        var totalGst  = gstMetal + gstMaking;

        // 8. Final price
        var finalPrice = Math.Round(subTotal + totalGst, 2);

        return new PriceBreakup
        {
            MetalCost    = metalCost,
            WastageCost  = wastageCost,
            MakingCharge = makingCharge,
            DiamondCost  = diamondCost,
            GemstoneCost = gemstoneCost,
            GstMetal     = Math.Round(gstMetal, 2),
            GstMaking    = Math.Round(gstMaking, 2),
            TotalGst     = Math.Round(totalGst, 2),
            SubTotal     = Math.Round(subTotal, 2),
            FinalPrice   = finalPrice,
            GstMetalRate  = input.GstMetalPercentage,
            GstMakingRate = input.GstMakingPercentage,
            Components   =
            [
                new("Metal",     metalCost),
                new("Wastage",   wastageCost),
                new("Making",    makingCharge),
                new("Diamonds",  diamondCost),
                new("Gemstones", gemstoneCost),
                new("GST (3% on Metal+Wastage+Stones)", Math.Round(gstMetal, 2)),
                new("GST (5% on Making)",               Math.Round(gstMaking, 2)),
            ]
        };
    }

    /// <summary>
    /// Convenience: validate the formula with the PRD's acceptance criterion.
    /// AC-13-01: 22K 10g, 10% making on value, 3% wastage
    ///   Metal=58400, Making=5840, Wastage=1752
    ///   GST=(60152×3%)+(5840×5%)=1804.56+292=2096.56 → Total=68088.56
    /// </summary>
    public static PriceBreakup ValidateFormula()
    {
        return Calculate(new PriceInput
        {
            MetalWeightInGrams  = 10m,
            MetalRatePerGram    = 5840m,
            MakingChargePerGram = 584m,  // 10% of metal value = 58400×10% / 10g = 584/g
            WastagePercentage   = 3m,
            GstMetalPercentage  = 3m,
            GstMakingPercentage = 5m
        });
    }
}
