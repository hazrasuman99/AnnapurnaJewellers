namespace ProductService.DTOs;

/// <summary>Request to add a gemstone component to a variant.</summary>
public record AddVariantGemstoneRequest(
    string GemstoneType,
    string Quality,
    decimal WeightInRatti,
    int Quantity = 1
);

/// <summary>Request to upsert a gemstone market rate.</summary>
public record UpsertGemstoneRateRequest(
    string GemstoneType,
    string Quality,
    decimal RatePerUnit,
    string RateUnit = "Ratti"
);
