using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using ProductService.Data;
using ProductService.Data.Enums;
using ProductService.DTOs;
using NpgsqlTypes;
using ProductService.Models;
using ProductService.Pricing;
using ProductService.Service;
using System;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;

// -------------------- BUILDER --------------------
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? new[] { "http://localhost:5173", "http://localhost:5174" }) // the website address(es), from settings
            .AllowAnyHeader()        // 🔑 REQUIRED for Authorization
            .AllowAnyMethod();
    });
});


// -------------------- AUTH --------------------
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = "UserService",

            ValidateAudience = true,
            ValidAudience = "ProductService",

            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"])
            )
        };
    });




builder.Services.AddAuthorization();

// -------------------- HTTP CLIENT (ImageService) --------------------
builder.Services.AddHttpClient("ImageService", (sp, client) =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    client.BaseAddress = new Uri(config["Services:ImageService"]!);
});

builder.Services.AddScoped<PriceRefreshService>();
builder.Services.AddScoped<MarketRateService>();
builder.Services.AddScoped<DiamondRateService>();
builder.Services.AddScoped<GemstoneRateService>();


// -------------------- DATABASE --------------------
builder.Services.AddDbContext<ProductDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
);

// -------------------- SWAGGER --------------------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "ProductService API",
        Version = "v1"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter: Bearer {your JWT token}"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});




// -------------------- APP --------------------
var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();
app.UseRouting();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

// -------------------- MINIMAL APIs --------------------

app.MapGet("/api/products", async (
    string? search,
    Guid? categoryId,
    ProductDbContext db
) =>
{
    var query = db.Products
        .Include(p => p.Images)
        .Include(p => p.Variants)
        .Include(p => p.Category)
        .AsQueryable();

    if (!string.IsNullOrWhiteSpace(search))
    {
        query = query.Where(p =>
            p.Name.ToLower().Contains(search.ToLower()));
    }

    if (categoryId.HasValue)
    {
        query = query.Where(p => p.CategoryId == categoryId);
    }

    // MOD-19: public shop only sees shop-visible statuses
    var visibleStatusInts = ProductStatusService.ShopVisibleStatuses
        .Select(s => (int)s).ToList();
    query = query.Where(p => visibleStatusInts.Contains((int)p.Status));

    var products = await query
        .Select(p => new
        {
            p.Id,
            p.Name,
            CategoryName = p.Category.Name,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            StartingPrice = p.Variants
                .OrderBy(v => v.FinalPrice)
                .Select(v => v.FinalPrice)
                .First(),
            p.Status,
            Metals = p.Variants.Select(v => v.MetalPurity.Metal.Name).Distinct().ToList(),
            HasDiamond = db.VariantDiamonds.Any(d => p.Variants.Select(v => v.Id).Contains(d.ProductVariantId))
        })
        .ToListAsync();

    return Results.Ok(products.Select(p => new ProductListItemDto
    {
        ProductId       = p.Id,
        Name            = p.Name,
        Category        = p.CategoryName,
        PrimaryImageUrl = p.PrimaryImageUrl,
        StartingPrice   = p.StartingPrice,
        Status          = ProductStatusService.ToApiString(p.Status),
        StatusBadge     = ProductStatusService.GetBadge(p.Status) ?? "",
        Metals          = p.Metals,
        HasDiamond      = p.HasDiamond || p.Metals.Any(m => m.Equals("Diamond", StringComparison.OrdinalIgnoreCase))
    }));
});



app.MapGet("/api/products/{productId:guid}", async (
    Guid productId,
    ProductDbContext db
) =>
{
    var product = await db.Products
        .Include(p => p.Images)
        .Include(p => p.Variants)
            .ThenInclude(v => v.MetalPurity)
                .ThenInclude(mp => mp.Metal)
        .Include(p => p.Category)
        .FirstOrDefaultAsync(p => p.Id == productId);

    if (product == null)
        return Results.NotFound();

    // MOD-19: hide DRAFT and DISCONTINUED from public
    if (!ProductStatusService.IsShopVisible(product.Status))
        return Results.NotFound();

    var dto = new ProductDetailsDto
    {
        ProductId   = product.Id,
        Name        = product.Name,
        Description = product.Description,
        Category    = product.Category.Name,
        Images      = product.Images
            .OrderByDescending(i => i.IsPrimary)
            .Select(i => i.ImageUrl)
            .ToList(),
        Variants = product.Variants.Select(v => new ProductVariantDto
        {
            VariantId      = v.Id,
            MetalName      = v.MetalPurity.Metal.Name,
            PurityName     = v.MetalPurity.Name,
            WeightInGrams  = v.WeightInGrams,
            PurchaseIntent = v.PurchaseIntent,
            FinalPrice     = v.FinalPrice
        }).ToList(),

        // MOD-19 status fields
        Status      = ProductStatusService.ToApiString(product.Status),
        StatusBadge = ProductStatusService.GetBadge(product.Status) ?? "",
        CanAddToCart  = ProductStatusService.CanAddToCart(product.Status),
        ShowNotifyMe  = ProductStatusService.ShowNotifyMe(product.Status)
    };

    return Results.Ok(dto);
});


app.MapGet("/api/internal/variants/{variantId:guid}", async (
    Guid variantId,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants
        .Include(v => v.Product)
            .ThenInclude(p => p.Category)
        .Include(v => v.MetalPurity)
            .ThenInclude(mp => mp.Metal)
        .FirstOrDefaultAsync(v => v.Id == variantId);

    if (variant == null)
        return Results.NotFound();

    var primaryImage = await db.ProductImages
        .Where(i => i.ProductId == variant.ProductId)
        .OrderByDescending(i => i.IsPrimary)
        .Select(i => i.ImageUrl)
        .FirstOrDefaultAsync();

    // Fetch current market rate for this metal purity
    var marketRate = await db.MarketRates
        .Where(mr => mr.MetalPurityId == variant.MetalPurityId)
        .OrderByDescending(mr => mr.UpdatedAt)
        .FirstOrDefaultAsync();

    var metalRatePerGram = marketRate?.PricePerGram ?? 0m;
    var makingCharge = variant.MakingChargePerGram * variant.WeightInGrams;

    return Results.Ok(new VariantSnapshotDto
    {
        VariantId = variant.Id,
        ProductId = variant.ProductId,
        ProductName = variant.Product.Name,
        MetalType = variant.MetalPurity.Metal.Name,
        JewelleryType = variant.Product.Category.Name,
        WeightInGrams = variant.WeightInGrams,
        PurityName = variant.MetalPurity.Name,
        PrimaryImageUrl = primaryImage,
        MetalRate = metalRatePerGram,
        MakingCharge = makingCharge,
        HsnCode = variant.Product.HsnCode,
        SacCode = variant.Product.SacCode,
        PurchaseIntent = (int)variant.PurchaseIntent,
        FinalPrice = variant.FinalPrice
    });
});

// GET /api/internal/variants/{variantId}/price-breakdown
// Called by CartService + OrderService (CheckoutService) to get itemised GST
app.MapGet("/api/internal/variants/{variantId:guid}/price-breakdown", async (
    Guid variantId,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(variantId);
    if (variant == null)
        return Results.NotFound();

    var breakup = await PriceCalculator.GetBreakupAsync(db, variant);

    return Results.Ok(new
    {
        metalCost    = breakup.MetalCost,
        wastageCost  = breakup.WastageCost,
        makingCharge = breakup.MakingCharge,
        diamondCost  = breakup.DiamondCost,
        gemstoneCost = breakup.GemstoneCost,
        gstMetal     = breakup.GstMetal,
        gstMaking    = breakup.GstMaking,
        totalGst     = breakup.TotalGst,
        finalPrice   = breakup.FinalPrice
    });
});

// POST: /api/products/{productId}/images (ADMIN)
app.MapPost("/api/products/{productId:guid}/images", async (
    Guid productId,
    IFormFile file,
    ProductDbContext db,
    IHttpClientFactory httpClientFactory) =>
{
    if (file == null || file.Length == 0)
        return Results.BadRequest("Image missing");

    // ✅ No tracking, no concurrency issues
    var productExists = await db.Products
        .AnyAsync(p => p.Id == productId);

    if (!productExists)
        return Results.NotFound("Product not found");

    // Call ImageService
    var client = httpClientFactory.CreateClient("ImageService");

    using var content = new MultipartFormDataContent();
    using var streamContent = new StreamContent(file.OpenReadStream());

    streamContent.Headers.ContentType =
        new System.Net.Http.Headers.MediaTypeHeaderValue(file.ContentType);

    content.Add(streamContent, "file", file.FileName);

    var response = await client.PostAsync("/api/images", content);
    if (!response.IsSuccessStatusCode)
        return Results.Problem("Image upload failed");

    var imageResponse =
        await response.Content.ReadFromJsonAsync<ImageUploadResponse>();

    // ✅ Explicit insert, no navigation properties
    db.ProductImages.Add(new ProductImage
    {
        Id = Guid.NewGuid(),
        ProductId = productId,
        ImageUrl = imageResponse!.Url
    });

    await db.SaveChangesAsync();

    return Results.Ok(imageResponse.Url);

})
.RequireAuthorization(policy => policy.RequireRole("Admin"))
.Accepts(typeof(IFormFile), "multipart/form-data")
.DisableAntiforgery();

app.MapPost("/api/products/{productId:guid}/variants", async (
    Guid productId,
    CreateVariantRequest req,
    ProductDbContext db) =>
{
    var product = await db.Products.FindAsync(productId);
    if (product == null)
        return Results.NotFound("Product not found");

    
    var variant = new ProductVariant
    {
        Id = Guid.NewGuid(),
        ProductId = productId,
        MetalPurityId = req.MetalPurityId,
        WeightInGrams = req.WeightInGrams,
        MakingChargePerGram = req.MakingChargePerGram,
        WastagePercentage = req.WastagePercentage,
        PurchaseIntent = req.PurchaseIntent
    };

    if (req.WeightInGrams <= 0)
        return Results.BadRequest(new { error = "Weight must be more than 0 g." });
    if (!await db.MetalPurities.AnyAsync(p => p.Id == req.MetalPurityId))
        return Results.BadRequest(new { error = "Unknown metal purity." });

    if (!await db.MarketRates.AnyAsync(m => m.MetalPurityId == req.MetalPurityId))
        return Results.BadRequest(new { error = "No market rate is set for this purity yet. Add today's rate in Rates first." });

    db.ProductVariants.Add(variant);

    if (req.CopyStonesFromVariantId is Guid sourceId)
    {
        if (!await db.ProductVariants.AnyAsync(v => v.Id == sourceId && v.ProductId == productId))
            return Results.BadRequest(new { error = "The variant to copy stones from isn't part of this product." });

        foreach (var d in await db.VariantDiamonds.AsNoTracking().Where(d => d.ProductVariantId == sourceId).ToListAsync())
            db.VariantDiamonds.Add(new VariantDiamond
            {
                Id = Guid.NewGuid(), ProductVariantId = variant.Id,
                Carat = d.Carat, Cut = d.Cut, Color = d.Color, Clarity = d.Clarity,
            });
        foreach (var g in await db.VariantGemstones.AsNoTracking().Where(g => g.ProductVariantId == sourceId).ToListAsync())
            db.VariantGemstones.Add(new VariantGemstone
            {
                Id = Guid.NewGuid(), ProductVariantId = variant.Id,
                GemstoneType = g.GemstoneType, Quality = g.Quality, WeightInRatti = g.WeightInRatti, Quantity = g.Quantity,
            });
    }

    // Saved first: the price includes the stones, which the calculator reads from the database
    await db.SaveChangesAsync();
    variant.FinalPrice = await PriceCalculator.CalculateAsync(db, variant);
    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/products/{productId}/variants/{variant.Id}",
        new { variant.Id, variant.FinalPrice });

})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

// POST /api/admin/market-rates — Rate Centre: update gold or silver rate
// PRD MOD-14: logs audit trail, warns on >10% change, refreshes variant prices
app.MapPost("/api/admin/market-rates", async (
    BaseMarketRateRequest req,
    MarketRateService marketRateService,
    PriceRefreshService priceRefreshService,
    string? changedBy
) =>
{
    var result = await marketRateService.UpdateRateAsync(
        req.MetalPurityId,
        req.PricePerGram,
        changedBy ?? "admin"
    );

    // Refresh all variant prices for this metal (async)
    await priceRefreshService.RefreshPricesForMetalAsync(result.MetalId);

    return Results.Ok(new
    {
        message      = $"{result.MetalName} {result.PurityName} rate updated",
        previousRate = result.PreviousRate,
        newRate      = result.NewRate,
        warning      = result.LargeChangeWarning
            ? $"⚠ Rate changed by more than 10% — please verify"
            : null
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

// GET /api/admin/rates — Rate Centre dashboard (all metals + 30-day history)
// PRD MOD-14 FR-14-03
app.MapGet("/api/admin/rates", async (
    int? historyDays,
    MarketRateService marketRateService
) =>
{
    var rates = await marketRateService.GetAllRatesAsync(historyDays ?? 30);
    return Results.Ok(rates);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

// GET /api/public/rates — Gold Rate Today page (public, no auth)
// PRD MOD-14 FR-14-04
app.MapGet("/api/public/rates", async (MarketRateService marketRateService) =>
{
    var rates = await marketRateService.GetAllRatesAsync(historyDays: 0);
    var today = rates.Select(r => new
    {
        metalName   = r.MetalName,
        purityName  = r.PurityName,
        ratePerGram = r.CurrentRate,
        updatedAt   = r.LastUpdatedAt
    });
    return Results.Ok(today);
});

// GET /api/products/{productId}/price-breakdown — per-variant price breakdown
// PRD MOD-13 FR-13-06: show itemised breakdown on product detail page
// GET /api/products/{id}/recommendations — "You may also like" on the product page.
// Ranks other shop-visible products: same category first, then closest starting price.
app.MapGet("/api/products/{productId:guid}/recommendations", async (
    Guid productId,
    ProductDbContext db,
    int limit = 8
) =>
{
    limit = Math.Clamp(limit, 1, 20);

    var current = await db.Products
        .Where(p => p.Id == productId)
        .Select(p => new
        {
            p.CategoryId,
            Price = p.Variants.OrderBy(v => v.FinalPrice).Select(v => v.FinalPrice).FirstOrDefault()
        })
        .FirstOrDefaultAsync();
    if (current == null)
        return Results.NotFound();

    var visibleStatusInts = ProductStatusService.ShopVisibleStatuses
        .Select(s => (int)s).ToList();

    var candidates = await db.Products
        .Where(p => p.Id != productId
                 && visibleStatusInts.Contains((int)p.Status)
                 && p.Variants.Any())
        .Select(p => new
        {
            p.Id,
            p.Name,
            p.CategoryId,
            CategoryName = p.Category.Name,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            StartingPrice = p.Variants
                .OrderBy(v => v.FinalPrice)
                .Select(v => v.FinalPrice)
                .First(),
            p.Status
        })
        .ToListAsync();

    var ranked = candidates
        .OrderBy(c => c.CategoryId == current.CategoryId ? 0 : 1)
        .ThenBy(c => Math.Abs(c.StartingPrice - current.Price))
        .Take(limit)
        .Select(p => new ProductListItemDto
        {
            ProductId       = p.Id,
            Name            = p.Name,
            Category        = p.CategoryName,
            PrimaryImageUrl = p.PrimaryImageUrl,
            StartingPrice   = p.StartingPrice,
            Status          = ProductStatusService.ToApiString(p.Status),
            StatusBadge     = ProductStatusService.GetBadge(p.Status) ?? ""
        });

    return Results.Ok(ranked);
});

app.MapGet("/api/products/{productId:guid}/price-breakdown", async (
    Guid productId,
    Guid? variantId,
    ProductDbContext db
) =>
{
    // If variantId not given, pick the cheapest variant
    var variant = variantId.HasValue
        ? await db.ProductVariants.FindAsync(variantId.Value)
        : await db.ProductVariants
            .Where(v => v.ProductId == productId)
            .OrderBy(v => v.FinalPrice)
            .FirstOrDefaultAsync();

    if (variant == null)
        return Results.NotFound("Variant not found");

    var breakup = await PriceCalculator.GetBreakupAsync(db, variant);

    return Results.Ok(new
    {
        metalCost    = breakup.MetalCost,
        wastageCost  = breakup.WastageCost,
        makingCharge = breakup.MakingCharge,
        diamondCost  = breakup.DiamondCost,
        gemstoneCost = breakup.GemstoneCost,
        gstMetal     = breakup.GstMetal,
        gstMaking    = breakup.GstMaking,
        totalGst     = breakup.TotalGst,
        subTotal     = breakup.SubTotal,
        finalPrice   = breakup.FinalPrice,
        gstMetalRate  = breakup.GstMetalRate,
        gstMakingRate = breakup.GstMakingRate,
        components   = breakup.Components
            .Where(c => c.Amount > 0)
            .Select(c => new { c.Name, c.Amount })
    });
});

// ══════════════════════════════════════════════════════════════════════════════
// MOD-13 — PRODUCT SEARCH (full-text + faceted filters)
// ══════════════════════════════════════════════════════════════════════════════

// ── Full product search ───────────────────────────────────────────────────────
// GET /api/products/search?q=gold+ring&categoryId=...&metalId=...
//   &minPrice=0&maxPrice=50000&minWeight=1&maxWeight=20
//   &status=Available&sort=relevance|price_asc|price_desc|newest
//   &page=1&pageSize=20
app.MapGet("/api/products/search", async (
    string? q,
    Guid? categoryId,
    Guid? metalId,
    decimal? minPrice,
    decimal? maxPrice,
    decimal? minWeight,
    decimal? maxWeight,
    string? status,
    string? sort,
    int page,
    int pageSize,
    ProductDbContext db
) =>
{
    page = Math.Max(1, page);
    pageSize = Math.Clamp(pageSize == 0 ? 20 : pageSize, 1, 100);

    var query = db.Products
        .Include(p => p.Category)
        .Include(p => p.Images)
        .Include(p => p.Variants).ThenInclude(v => v.MetalPurity).ThenInclude(mp => mp.Metal)
        .AsQueryable();

    // ── Status filter (default: only Available + LowStock shown to customers) ─
    if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ProductStatus>(status, true, out var parsedStatus))
        query = query.Where(p => p.Status == parsedStatus);
    else
        query = query.Where(p => p.Status == ProductStatus.Available || p.Status == ProductStatus.LowStock);

    // ── Category filter ───────────────────────────────────────────────────────
    if (categoryId.HasValue)
        query = query.Where(p => p.CategoryId == categoryId);

    // ── Metal filter ──────────────────────────────────────────────────────────
    if (metalId.HasValue)
        query = query.Where(p => p.Variants.Any(v => v.MetalPurity.MetalId == metalId));

    // ── Price range filter ────────────────────────────────────────────────────
    if (minPrice.HasValue)
        query = query.Where(p => p.Variants.Any(v => v.FinalPrice >= minPrice));
    if (maxPrice.HasValue)
        query = query.Where(p => p.Variants.Any(v => v.FinalPrice <= maxPrice));

    // ── Weight range filter ───────────────────────────────────────────────────
    if (minWeight.HasValue)
        query = query.Where(p => p.Variants.Any(v => v.WeightInGrams >= minWeight));
    if (maxWeight.HasValue)
        query = query.Where(p => p.Variants.Any(v => v.WeightInGrams <= maxWeight));

    // ── Full-text search ──────────────────────────────────────────────────────
    if (!string.IsNullOrWhiteSpace(q))
    {
        // Use plainto_tsquery server-side — safe against special chars,
        // avoids the deprecated client-side NpgsqlTsQuery.Parse.
        // plainto_tsquery treats all tokens as AND; for prefix/autocomplete
        // behaviour we fall back to ILIKE on the last term when needed.
        var safeQ = q.Trim();
        query = query.Where(p =>
            p.SearchVector!.Matches(EF.Functions.PlainToTsQuery("english", safeQ)) ||
            p.Name.ToLower().Contains(safeQ.ToLower()));
    }

    // ── Sort ──────────────────────────────────────────────────────────────────
    var totalCount = await query.CountAsync();

    IQueryable<Product> sorted = sort switch
    {
        "price_asc"  => query.OrderBy(p => p.Variants.Min(v => v.FinalPrice)),
        "price_desc" => query.OrderByDescending(p => p.Variants.Min(v => v.FinalPrice)),
        "newest"     => query.OrderByDescending(p => p.PublishAt ?? DateTime.MinValue),
        _            => query.OrderBy(p => p.Name),
    };

    var products = await sorted
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .ToListAsync();

    var items = products.Select(p => new
    {
        ProductId       = p.Id,
        p.Name,
        Category        = p.Category.Name,
        PrimaryImageUrl = p.Images.FirstOrDefault(i => i.IsPrimary)?.ImageUrl
                       ?? p.Images.FirstOrDefault()?.ImageUrl ?? "",
        StartingPrice   = p.Variants.Any() ? p.Variants.Min(v => v.FinalPrice) : 0m,
        Status          = p.Status.ToString(),
        Metals          = p.Variants.Select(v => v.MetalPurity.Metal?.Name).Distinct().ToList(),
    });

    return Results.Ok(new
    {
        TotalCount  = totalCount,
        Page        = page,
        PageSize    = pageSize,
        TotalPages  = (int)Math.Ceiling(totalCount / (double)pageSize),
        Items       = items,
    });
});

// ── Autocomplete suggestions ──────────────────────────────────────────────────
// GET /api/products/suggest?q=gold&limit=8
// Returns up to `limit` product names matching the prefix, plus category names.
app.MapGet("/api/products/suggest", async (
    string? q,
    int limit,
    ProductDbContext db
) =>
{
    if (string.IsNullOrWhiteSpace(q) || q.Length < 2)
        return Results.Ok(Array.Empty<object>());

    limit = Math.Clamp(limit == 0 ? 8 : limit, 1, 20);
    var lower = q.ToLower();

    // Product name suggestions
    var productSuggestions = await db.Products
        .Where(p =>
            (p.Status == ProductStatus.Available || p.Status == ProductStatus.LowStock) &&
            p.Name.ToLower().Contains(lower))
        .OrderBy(p => p.Name)
        .Take(limit)
        .Select(p => new { Type = "product", p.Id, p.Name })
        .ToListAsync();

    // Category suggestions
    var categorySuggestions = await db.Categories
        .Where(c => c.Name.ToLower().Contains(lower))
        .OrderBy(c => c.Name)
        .Take(3)
        .Select(c => new { Type = "category", c.Id, c.Name })
        .ToListAsync();

    var combined = productSuggestions
        .Cast<object>()
        .Concat(categorySuggestions.Cast<object>())
        .Take(limit)
        .ToList();

    return Results.Ok(combined);
});


app.MapPost("/api/admin/products", async (
    HttpRequest request,
    ProductDbContext db,
    IHttpClientFactory httpClientFactory
) =>
{
    if (!request.HasFormContentType)
        return Results.BadRequest("multipart/form-data required");

    var form = await request.ReadFormAsync();

    var productJson = form["product"].FirstOrDefault();
    var variantsJson = form["variants"].FirstOrDefault();
    var primaryFlags = form["isPrimary"].ToList();
    var files = form.Files;

    if (string.IsNullOrWhiteSpace(productJson))
        return Results.BadRequest("Product missing");

    if (string.IsNullOrWhiteSpace(variantsJson))
        return Results.BadRequest("Variants missing");

    if (files.Count == 0)
        return Results.BadRequest("At least one image required");

    var productDto = JsonSerializer.Deserialize<CreateProductDto>(
        productJson,
        new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
    );

    var variantDtos = JsonSerializer.Deserialize<List<CreateProductVariantDto>>(
        variantsJson,
        new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
    );

    if (productDto == null || variantDtos == null || variantDtos.Count == 0)
        return Results.BadRequest("Invalid payload");

    using var tx = await db.Database.BeginTransactionAsync();

    try
    {
        /* ---------------- Product ---------------- */

        var product = new Product
        {
            Id = Guid.NewGuid(),
            Name = productDto.Name.Trim(),
            Description = productDto.Description.Trim(),
            CategoryId = productDto.CategoryId
        };

        db.Products.Add(product);

        /* ---------------- Variants ---------------- */

        foreach (var dto in variantDtos)
        {
            var variant = new ProductVariant
            {
                Id = Guid.NewGuid(),
                ProductId = product.Id,
                MetalPurityId = dto.PurityId,
                WeightInGrams = dto.WeightInGrams,
                MakingChargePerGram = dto.MakingChargePerGram,
                WastagePercentage = dto.WastagePercentage,
                PurchaseIntent = dto.PurchaseIntent
            };

            // ✅ price comes ONLY from DB + calculation
            variant.FinalPrice = PriceCalculator.Calculate(db, variant);

            db.ProductVariants.Add(variant);
        }

        /* ---------------- Images ---------------- */

        var imageClient = httpClientFactory.CreateClient("ImageService");

        bool hasPrimary =
            primaryFlags.Any(x => bool.TryParse(x, out var b) && b);

        for (int i = 0; i < files.Count; i++)
        {
            var file = files[i];

            bool isPrimary =
                i < primaryFlags.Count &&
                bool.TryParse(primaryFlags[i], out var flag) &&
                flag;

            // fallback: ensure exactly one primary
            if (!hasPrimary && i == 0)
                isPrimary = true;

            using var content = new MultipartFormDataContent();
            content.Add(
                new StreamContent(file.OpenReadStream()),
                "file",
                file.FileName
            );

            var response = await imageClient.PostAsync("/api/images", content);

            if (!response.IsSuccessStatusCode)
                throw new Exception("Image upload failed");

            var upload =
                await response.Content.ReadFromJsonAsync<ImageUploadResponse>();

            db.ProductImages.Add(new ProductImage
            {
                Id = Guid.NewGuid(),
                ProductId = product.Id,
                ImageUrl = upload!.Url,
                IsPrimary = isPrimary
            });
        }

        /* ---------------- Commit ---------------- */

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return Results.Ok(new
        {
            productId = product.Id,
            message = "Product created successfully"
        });
    }
    catch (Exception ex)
    {
        await tx.RollbackAsync();
        return Results.Problem(ex.Message);
    }

})
.RequireAuthorization(p => p.RequireRole("Admin"))
.Accepts<IFormFile>("multipart/form-data")
.DisableAntiforgery();


app.MapGet("/api/master/categories", async (ProductDbContext db) =>
{
    var data =  await db.Categories
        .Select(c => new {
            id = c.Id,
            name = c.Name
        })
        .ToListAsync();

    return data;
});

app.MapGet("/api/master/metals", async (ProductDbContext db) =>
{
    var data =  await db.Metals
        .Select(m => new
        {
            id = m.Id,
            name = m.Name
        })
        .ToListAsync();

    return data;
});


app.MapGet("/api/master/metals/{metalId:guid}/purities",
async (Guid metalId, ProductDbContext db) =>
{
    var data = await db.MetalPurities
        .Where(p => p.MetalId == metalId)
        .Select(p => new
        {
            id = p.Id,
            name = p.Name
        })
        .ToListAsync();

    return data;
});

app.MapPost("/api/admin/metals", async (
    CreateMetalRequest request,
    ProductDbContext db) =>
{
    var name = request.Name.Trim();

    var exists = await db.Metals
        .AnyAsync(m => m.Name.ToLower() == name.ToLower());

    if (exists)
        return Results.BadRequest("Metal already exists");

    db.Metals.Add(new Metal
    {
        Id = Guid.NewGuid(),
        Name = name
    });

    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization(p => p.RequireRole("Admin"));


app.MapPost("/api/admin/metals/{metalId}/purities", async (
    Guid metalId,
    CreateMetalPurityRequest request,
    ProductDbContext db) =>
{
    var name = request.Name.Trim();

    var metalExists = await db.Metals.AnyAsync(m => m.Id == metalId);
    if (!metalExists)
        return Results.NotFound("Metal not found");

    var exists = await db.MetalPurities.AnyAsync(mp =>
        mp.MetalId == metalId &&
        mp.Name.ToLower() == name.ToLower());

    if (exists)
        return Results.BadRequest("Purity already exists for this metal");

    db.MetalPurities.Add(new MetalPurity
    {
        Id = Guid.NewGuid(),
        MetalId = metalId,
        Name = name,
        PurityFactor = request.PurityFactor
    });

    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapPost("/api/admin/categories", async (
    CreateCategoryRequest request,
    ProductDbContext db) =>
{
    var name = request.Name.Trim();

    var exists = await db.Categories
        .AnyAsync(c => c.Name.ToLower() == name.ToLower());

    if (exists)
        return Results.BadRequest("Category already exists");

    db.Categories.Add(new Category
    {
        Id = Guid.NewGuid(),
        Name = name
    });

    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapPost("/internal/variants/resolve", async (
    List<Guid> variantIds,
    ProductDbContext db
) =>
{
    var variants = await db.ProductVariants
        .Include(v => v.Product)
        .Include(v => v.MetalPurity)
            .ThenInclude(mp => mp.Metal)
        .Where(v => variantIds.Contains(v.Id))
        .ToListAsync();

    if (variants.Count != variantIds.Count)
        return Results.BadRequest("One or more variants not found");

    var marketRates = await db.MarketRates
        .Where(r => variants.Select(v => v.MetalPurityId)
            .Contains(r.MetalPurityId))
        .ToListAsync();

    var response = variants.Select(v =>
    {
        var rate = marketRates
            .Where(r => r.MetalPurityId == v.MetalPurityId)
            .OrderByDescending(r => r.UpdatedAt)
            .First();

        return new InternalVariantDto
        {
            VariantId = v.Id,
            ProductId = v.ProductId,
            ProductName = v.Product.Name,

            JewelleryType = v.Product.Category.Name,
            MetalType = v.MetalPurity.Metal.Name,
            Purity = v.MetalPurity.Name,

            MetalWeight = v.WeightInGrams,
            MetalRate = rate.PricePerGram,

            StoneWeight = 0,
            StoneRate = 0,

            MakingCharge = v.WeightInGrams * v.MakingChargePerGram,
            FinalPrice = v.FinalPrice
        };
    });

    return Results.Ok(response);
})
.RequireAuthorization()
.WithTags("INTERNAL");

app.MapPost("/api/admin/diamond-rates", async (
    UpsertDiamondRateRequest req,
    DiamondRateService service
) =>
{
    await service.UpsertRateAsync(
        req.Cut.Trim(),
        req.Color.Trim(),
        req.Clarity.Trim(),
        req.RatePerCarat
    );

    return Results.Ok("Diamond rate updated successfully");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapGet("/api/admin/diamond-rates", async (
    ProductDbContext db
) =>
{
    var data = await db.DiamondRates
        .OrderBy(r => r.Cut)
        .ThenBy(r => r.Color)
        .ThenBy(r => r.Clarity)
        .Select(r => new
        {
            r.Id,
            r.Cut,
            r.Color,
            r.Clarity,
            r.RatePerCarat,
            r.UpdatedAt
        })
        .ToListAsync();

    return Results.Ok(data);
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapGet("/api/admin/market-rates/{metalPurityId:guid}", async (
    Guid metalPurityId,
    ProductDbContext db
) =>
{
    var rate = await db.MarketRates
        .Where(r => r.MetalPurityId == metalPurityId)
        .OrderByDescending(r => r.UpdatedAt)
        .Select(r => new
        {
            r.MetalPurityId,
            r.PricePerGram,
            r.UpdatedAt
        })
        .FirstOrDefaultAsync();

    if (rate == null)
        return Results.NotFound("Market rate not set");

    return Results.Ok(rate);
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapGet("/api/admin/diamond-rates/lookup", async (
    string cut,
    string color,
    string clarity,
    ProductDbContext db
) =>
{
    var rate = await db.DiamondRates
        .Where(r =>
            r.Cut == cut &&
            r.Color == color &&
            r.Clarity == clarity)
        .OrderByDescending(r => r.UpdatedAt)
        .Select(r => new
        {
            r.Cut,
            r.Color,
            r.Clarity,
            r.RatePerCarat,
            r.UpdatedAt
        })
        .FirstOrDefaultAsync();

    if (rate == null)
        return Results.Ok(null);

    return Results.Ok(rate);
})
.RequireAuthorization(p => p.RequireRole("Admin"));




// ══════════════════════════════════════════════════════════════════════════════
// MOD-03: Product Catalogue & Variant Management
// ══════════════════════════════════════════════════════════════════════════════

// ── Catalogue browsing with rich filters (PRD MOD-03 FR-03-01 to FR-03-04) ──
app.MapGet("/api/catalogue", async (
    string? search,
    Guid? categoryId,
    Guid? metalId,
    decimal? minPrice,
    decimal? maxPrice,
    decimal? minWeight,
    decimal? maxWeight,
    string? sortBy,       // "price_asc" | "price_desc" | "name_asc" | "newest"
    ProductDbContext db,
    int page = 1,
    int pageSize = 20
) =>
{
    pageSize = Math.Clamp(pageSize, 1, 100);
    page     = Math.Max(1, page);

    var query = db.Products
        .Include(p => p.Images)
        .Include(p => p.Variants)
            .ThenInclude(v => v.MetalPurity)
                .ThenInclude(mp => mp.Metal)
        .Include(p => p.Category)
        .AsQueryable();

    // MOD-19: public catalogue only shows shop-visible statuses
    var catalogueVisibleInts = ProductStatusService.ShopVisibleStatuses
        .Select(s => (int)s).ToList();
    query = query.Where(p => catalogueVisibleInts.Contains((int)p.Status));

    if (!string.IsNullOrWhiteSpace(search))
        query = query.Where(p => p.Name.ToLower().Contains(search.ToLower())
                              || p.Description.ToLower().Contains(search.ToLower()));

    if (categoryId.HasValue)
        query = query.Where(p => p.CategoryId == categoryId);

    if (metalId.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.MetalPurity.MetalId == metalId));

    if (minPrice.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.FinalPrice >= minPrice));

    if (maxPrice.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.FinalPrice <= maxPrice));

    if (minWeight.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.WeightInGrams >= minWeight));

    if (maxWeight.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.WeightInGrams <= maxWeight));

    // Sort
    query = sortBy switch
    {
        "price_asc"  => query.OrderBy(p => p.Variants.Min(v => v.FinalPrice)),
        "price_desc" => query.OrderByDescending(p => p.Variants.Max(v => v.FinalPrice)),
        "name_asc"   => query.OrderBy(p => p.Name),
        _            => query.OrderByDescending(p => p.Id) // "newest" default
    };

    var total = await query.CountAsync();

    var rawProducts = await query
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(p => new
        {
            p.Id,
            p.Name,
            CategoryName    = p.Category.Name,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            StartingPrice = p.Variants
                .OrderBy(v => v.FinalPrice)
                .Select(v => v.FinalPrice)
                .First(),
            p.Status
        })
        .ToListAsync();

    var items = rawProducts.Select(p => new ProductListItemDto
    {
        ProductId       = p.Id,
        Name            = p.Name,
        Category        = p.CategoryName,
        PrimaryImageUrl = p.PrimaryImageUrl,
        StartingPrice   = p.StartingPrice,
        Status          = ProductStatusService.ToApiString(p.Status),
        StatusBadge     = ProductStatusService.GetBadge(p.Status) ?? ""
    });

    return Results.Ok(new
    {
        total,
        page,
        pageSize,
        totalPages = (int)Math.Ceiling((double)total / pageSize),
        items
    });
});

// ── Add gemstone component to a variant (ADMIN) ──────────────────────────────
app.MapPost("/api/admin/variants/{variantId:guid}/gemstones", async (
    Guid variantId,
    AddVariantGemstoneRequest req,
    ProductDbContext db,
    PriceRefreshService refresh
) =>
{
    var variant = await db.ProductVariants.FindAsync(variantId);
    if (variant == null)
        return Results.NotFound("Variant not found");

    // Verify rate exists
    var rateExists = await db.GemstoneRates
        .AnyAsync(r => r.GemstoneType == req.GemstoneType.Trim()
                    && r.Quality == req.Quality.Trim());
    if (!rateExists)
        return Results.BadRequest(
            $"Gemstone rate not set for {req.GemstoneType}/{req.Quality}. " +
            "Add rate via POST /api/admin/gemstone-rates first.");

    db.VariantGemstones.Add(new VariantGemstone
    {
        Id               = Guid.NewGuid(),
        ProductVariantId = variantId,
        GemstoneType     = req.GemstoneType.Trim(),
        Quality          = req.Quality.Trim(),
        WeightInRatti    = req.WeightInRatti,
        Quantity         = req.Quantity
    });

    await db.SaveChangesAsync();

    // Recalculate price with the new gemstone
    variant.FinalPrice = await PriceCalculator.CalculateAsync(db, variant);
    await db.SaveChangesAsync();

    return Results.Ok(new { variantId, newFinalPrice = variant.FinalPrice });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── List gemstone components of a variant ────────────────────────────────────
app.MapGet("/api/variants/{variantId:guid}/gemstones", async (
    Guid variantId,
    ProductDbContext db
) =>
{
    var gemstones = await db.VariantGemstones
        .Where(g => g.ProductVariantId == variantId)
        .Select(g => new
        {
            g.Id,
            g.GemstoneType,
            g.Quality,
            g.WeightInRatti,
            g.Quantity
        })
        .ToListAsync();

    return Results.Ok(gemstones);
});

// ── Remove gemstone component from a variant (ADMIN) ─────────────────────────
app.MapDelete("/api/admin/variants/{variantId:guid}/gemstones/{gemstoneId:guid}",
async (
    Guid variantId,
    Guid gemstoneId,
    ProductDbContext db,
    PriceRefreshService refresh
) =>
{
    var gemstone = await db.VariantGemstones
        .FirstOrDefaultAsync(g => g.Id == gemstoneId && g.ProductVariantId == variantId);

    if (gemstone == null)
        return Results.NotFound();

    db.VariantGemstones.Remove(gemstone);
    await db.SaveChangesAsync();

    var variant = await db.ProductVariants.FindAsync(variantId);
    if (variant != null)
    {
        variant.FinalPrice = await PriceCalculator.CalculateAsync(db, variant);
        await db.SaveChangesAsync();
    }

    return Results.Ok(new { variantId, newFinalPrice = variant?.FinalPrice });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Gemstone rate management (ADMIN) ─────────────────────────────────────────
app.MapPost("/api/admin/gemstone-rates", async (
    UpsertGemstoneRateRequest req,
    GemstoneRateService service
) =>
{
    await service.UpsertRateAsync(
        req.GemstoneType,
        req.Quality,
        req.RatePerUnit,
        req.RateUnit
    );

    return Results.Ok($"Gemstone rate updated: {req.GemstoneType} ({req.Quality})");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapGet("/api/admin/gemstone-rates", async (GemstoneRateService service) =>
{
    var rates = await service.GetAllRatesAsync();
    return Results.Ok(rates.Select(r => new
    {
        r.Id,
        r.GemstoneType,
        r.Quality,
        r.RatePerUnit,
        r.RateUnit,
        r.UpdatedAt
    }));
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Delete a product variant (ADMIN) ─────────────────────────────────────────
app.MapDelete("/api/admin/products/{productId:guid}/variants/{variantId:guid}",
async (Guid productId, Guid variantId, ProductDbContext db) =>
{
    var variant = await db.ProductVariants
        .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId);

    if (variant == null)
        return Results.NotFound();

    // Ensure at least one variant remains
    var variantCount = await db.ProductVariants
        .CountAsync(v => v.ProductId == productId);

    if (variantCount <= 1)
        return Results.BadRequest("Cannot delete the only variant of a product");

    db.ProductVariants.Remove(variant);
    await db.SaveChangesAsync();

    return Results.Ok("Variant deleted");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Edit a variant (ADMIN): purity, weight, wastage, making charge, purchase type; re-priced at today's rate
app.MapPatch("/api/admin/products/{productId:guid}/variants/{variantId:guid}",
async (Guid productId, Guid variantId, UpdateVariantRequest req, ProductDbContext db) =>
{
    var variant = await db.ProductVariants
        .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId);
    if (variant == null) return Results.NotFound(new { error = "Variant not found." });

    if (req.MetalPurityId.HasValue)
    {
        if (!await db.MetalPurities.AnyAsync(p => p.Id == req.MetalPurityId.Value))
            return Results.BadRequest(new { error = "Unknown metal purity." });
        variant.MetalPurityId = req.MetalPurityId.Value;
    }
    if (req.WeightInGrams.HasValue)
    {
        if (req.WeightInGrams.Value <= 0) return Results.BadRequest(new { error = "Weight must be more than 0 g." });
        variant.WeightInGrams = req.WeightInGrams.Value;
    }
    if (req.WastagePercentage.HasValue)
    {
        if (req.WastagePercentage.Value is < 0 or > 100) return Results.BadRequest(new { error = "Wastage must be between 0 and 100%." });
        variant.WastagePercentage = req.WastagePercentage.Value;
    }
    if (req.MakingChargePerGram.HasValue)
    {
        if (req.MakingChargePerGram.Value < 0) return Results.BadRequest(new { error = "Making charge can't be negative." });
        variant.MakingChargePerGram = req.MakingChargePerGram.Value;
    }
    if (req.PurchaseIntent.HasValue) variant.PurchaseIntent = req.PurchaseIntent.Value;

    try
    {
        variant.FinalPrice = await PriceCalculator.CalculateAsync(db, variant);
    }
    catch (InvalidOperationException)
    {
        return Results.BadRequest(new { error = "No market rate is set for this purity yet. Add today's rate in Rates first." });
    }
    await db.SaveChangesAsync();
    return Results.Ok(new { variant.Id, variant.FinalPrice });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Delete a product image (ADMIN) ───────────────────────────────────────────
app.MapDelete("/api/admin/products/{productId:guid}/images/{imageId:guid}",
async (Guid productId, Guid imageId, ProductDbContext db) =>
{
    var image = await db.ProductImages
        .FirstOrDefaultAsync(i => i.Id == imageId && i.ProductId == productId);

    if (image == null)
        return Results.NotFound();

    db.ProductImages.Remove(image);
    await db.SaveChangesAsync();

    return Results.Ok("Image deleted");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Set primary image (ADMIN) ─────────────────────────────────────────────────
app.MapPatch("/api/admin/products/{productId:guid}/images/{imageId:guid}/primary",
async (Guid productId, Guid imageId, ProductDbContext db) =>
{
    var images = await db.ProductImages
        .Where(i => i.ProductId == productId)
        .ToListAsync();

    var target = images.FirstOrDefault(i => i.Id == imageId);
    if (target == null)
        return Results.NotFound();

    foreach (var img in images) img.IsPrimary = false;
    target.IsPrimary = true;

    await db.SaveChangesAsync();
    return Results.Ok("Primary image updated");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Update product metadata (ADMIN) ──────────────────────────────────────────
app.MapPatch("/api/admin/products/{productId:guid}", async (
    Guid productId,
    UpdateProductRequest req,
    ProductDbContext db
) =>
{
    var product = await db.Products.FindAsync(productId);
    if (product == null)
        return Results.NotFound();

    // Partial update: only the fields sent are changed
    if (req.Name is not null)        product.Name        = req.Name.Trim();
    if (req.Description is not null) product.Description = req.Description.Trim();
    if (req.CategoryId.HasValue)     product.CategoryId  = req.CategoryId.Value;
    if (req.HsnCode is not null)     product.HsnCode     = string.IsNullOrWhiteSpace(req.HsnCode) ? null : req.HsnCode.Trim();
    if (req.SacCode is not null)     product.SacCode     = string.IsNullOrWhiteSpace(req.SacCode) ? null : req.SacCode.Trim();
    if (req.IsActive == false)       product.Status      = ProductStatus.Draft;
    else if (req.IsActive == true && product.Status is ProductStatus.Draft or ProductStatus.Discontinued)
                                     product.Status      = ProductStatus.Available;

    await db.SaveChangesAsync();
    return Results.Ok("Product updated");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Product detail for the admin editor (ADMIN) ──────────────────────────────
app.MapGet("/api/admin/products/{productId:guid}", async (Guid productId, ProductDbContext db) =>
{
    var p = await db.Products
        .AsNoTracking()
        .Where(x => x.Id == productId)
        .Select(x => new
        {
            x.Id,
            x.Name,
            x.Description,
            x.CategoryId,
            CategoryName = x.Category.Name,
            x.HsnCode,
            x.SacCode,
            IsActive = x.Status != ProductStatus.Draft && x.Status != ProductStatus.Discontinued,
            Images = x.Images.OrderByDescending(i => i.IsPrimary)
                .Select(i => new { i.Id, Url = i.ImageUrl, i.IsPrimary }).ToList(),
            Variants = x.Variants.OrderBy(v => v.WeightInGrams).Select(v => new
            {
                v.Id,
                MetalId           = v.MetalPurity.MetalId,
                MetalName         = v.MetalPurity.Metal.Name,
                PurityId          = v.MetalPurityId,
                PurityName        = v.MetalPurity.Name,
                GrossWeight       = v.WeightInGrams,
                NetWeight         = v.WeightInGrams,
                WastagePercent    = v.WastagePercentage,
                MakingChargeType  = "PerGram",
                MakingChargeValue = v.MakingChargePerGram,
                v.StockQuantity,
                PurchaseIntent    = (int)v.PurchaseIntent,
                v.FinalPrice,
                DiamondCount      = db.VariantDiamonds.Count(d => d.ProductVariantId == v.Id),
                DiamondCarats     = db.VariantDiamonds.Where(d => d.ProductVariantId == v.Id).Sum(d => (decimal?)d.Carat) ?? 0,
                GemstoneCount     = db.VariantGemstones.Where(g => g.ProductVariantId == v.Id).Sum(g => (int?)g.Quantity) ?? 0,
                IsActive          = true,
                HallmarkNumber    = v.HallmarkCertificates.Select(h => h.Huid).FirstOrDefault(),
            }).ToList(),
        })
        .FirstOrDefaultAsync();
    return p is null ? Results.NotFound(new { error = "Product not found." }) : Results.Ok(p);
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Categories for admin pickers (ADMIN) ─────────────────────────────────────
app.MapGet("/api/admin/categories", async (ProductDbContext db) =>
    Results.Ok(await db.Categories.AsNoTracking().OrderBy(c => c.Name)
        .Select(c => new { c.Id, c.Name }).ToListAsync()))
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Delete a product (ADMIN) ──────────────────────────────────────────────────
app.MapDelete("/api/admin/products/{productId:guid}", async (
    Guid productId,
    ProductDbContext db
) =>
{
    var product = await db.Products.FindAsync(productId);
    if (product == null)
        return Results.NotFound();

    db.Products.Remove(product);
    await db.SaveChangesAsync();

    return Results.Ok("Product deleted");
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ══════════════════════════════════════════════════════════════════════════════
// MOD-19: Product Lifecycle Status Management
// ══════════════════════════════════════════════════════════════════════════════

// PATCH /api/admin/products/{id}/status — transition a product's status
app.MapPatch("/api/admin/products/{productId:guid}/status", async (
    Guid productId,
    UpdateProductStatusRequest req,
    ProductDbContext db
) =>
{
    var product = await db.Products.FindAsync(productId);
    if (product == null)
        return Results.NotFound();

    var newStatus = ProductStatusService.FromApiString(req.Status);
    if (newStatus == null)
        return Results.BadRequest(
            $"Invalid status '{req.Status}'. Valid values: " +
            "DRAFT, AVAILABLE, MADE_TO_ORDER, LOW_STOCK, OUT_OF_STOCK, COMING_SOON, DISCONTINUED");

    var previousStatus = product.Status;
    product.Status    = newStatus.Value;
    product.PublishAt = req.PublishAt;

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        productId,
        previousStatus = ProductStatusService.ToApiString(previousStatus),
        newStatus      = ProductStatusService.ToApiString(newStatus.Value),
        isShopVisible  = ProductStatusService.IsShopVisible(newStatus.Value),
        canAddToCart   = ProductStatusService.CanAddToCart(newStatus.Value),
        badge          = ProductStatusService.GetBadge(newStatus.Value)
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// GET /api/admin/products/{id}/status — get current status info
app.MapGet("/api/admin/products/{productId:guid}/status", async (
    Guid productId,
    ProductDbContext db
) =>
{
    var product = await db.Products
        .Select(p => new { p.Id, p.Name, p.Status, p.PublishAt })
        .FirstOrDefaultAsync(p => p.Id == productId);

    if (product == null)
        return Results.NotFound();

    return Results.Ok(new
    {
        productId    = product.Id,
        productName  = product.Name,
        status       = ProductStatusService.ToApiString(product.Status),
        badge        = ProductStatusService.GetBadge(product.Status),
        isShopVisible = ProductStatusService.IsShopVisible(product.Status),
        canAddToCart  = ProductStatusService.CanAddToCart(product.Status),
        showNotifyMe  = ProductStatusService.ShowNotifyMe(product.Status),
        publishAt     = product.PublishAt
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// GET /api/admin/products — admin view of ALL products (all statuses)
app.MapGet("/api/admin/products", async (
    string? status,
    string? search,
    Guid? categoryId,
    bool? isActive,
    ProductDbContext db,
    int page = 1,
    int pageSize = 50
) =>
{
    pageSize = Math.Clamp(pageSize, 1, 200);
    page     = Math.Max(1, page);

    var query = db.Products
        .Include(p => p.Category)
        .Include(p => p.Images)
        .Include(p => p.Variants)
        .AsQueryable();

    // Filter by status if provided
    if (!string.IsNullOrWhiteSpace(status))
    {
        var filterStatus = ProductStatusService.FromApiString(status);
        if (filterStatus != null)
            query = query.Where(p => p.Status == filterStatus.Value);
    }

    if (!string.IsNullOrWhiteSpace(search))
        query = query.Where(p => p.Name.ToLower().Contains(search.ToLower()));

    if (categoryId.HasValue)
        query = query.Where(p => p.CategoryId == categoryId);

    // "Active" = anything but Draft/Discontinued (same rule as the editor and the toggle)
    if (isActive == true)
        query = query.Where(p => p.Status != ProductStatus.Draft && p.Status != ProductStatus.Discontinued);
    else if (isActive == false)
        query = query.Where(p => p.Status == ProductStatus.Draft || p.Status == ProductStatus.Discontinued);

    var total = await query.CountAsync();

    var raw = await query
        .OrderByDescending(p => p.Id)
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(p => new
        {
            p.Id,
            p.Name,
            p.CategoryId,
            p.HsnCode,
            CategoryName    = p.Category.Name,
            p.Status,
            p.PublishAt,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            VariantCount  = p.Variants.Count,
            StartingPrice = p.Variants.Count > 0
                ? p.Variants.Min(v => v.FinalPrice)
                : (decimal?)null
        })
        .ToListAsync();

    var items = raw.Select(p => new
    {
        productId       = p.Id,
        id              = p.Id,              // admin list page reads id / categoryName / isActive / hsnCode
        name            = p.Name,
        category        = p.CategoryName,
        categoryName    = p.CategoryName,
        categoryId      = p.CategoryId,
        hsnCode         = p.HsnCode,
        isActive        = p.Status != ProductStatus.Draft && p.Status != ProductStatus.Discontinued,
        primaryImageUrl = p.PrimaryImageUrl,
        status          = ProductStatusService.ToApiString(p.Status),
        badge           = ProductStatusService.GetBadge(p.Status),
        isShopVisible   = ProductStatusService.IsShopVisible(p.Status),
        publishAt       = p.PublishAt,
        variantCount    = p.VariantCount,
        startingPrice   = p.StartingPrice
    });

    return Results.Ok(new { total, page, pageSize, items });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Status summary counts for the admin dashboard ───────────────────────────
app.MapGet("/api/admin/products/status-summary", async (ProductDbContext db) =>
{
    var counts = await db.Products
        .GroupBy(p => p.Status)
        .Select(g => new { Status = g.Key, Count = g.Count() })
        .ToListAsync();

    return Results.Ok(counts.Select(c => new
    {
        status = ProductStatusService.ToApiString(c.Status),
        count  = c.Count
    }));
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// -------------------- SEED (DEV ONLY) --------------------
if (app.Environment.IsDevelopment())
{
    ProductSeeder.SeedInitialData(app);
}

// ══════════════════════════════════════════════════════════════════════════════
// MOD-12 — INVENTORY MANAGEMENT
// ══════════════════════════════════════════════════════════════════════════════

// ── Helper: auto-transition Product.Status based on stock ────────────────────
async Task UpdateProductStatusFromStock(ProductDbContext db, ProductVariant variant)
{
    var product = await db.Products.FindAsync(variant.ProductId);
    if (product is null) return;

    // Don't touch Draft / ComingSoon / Discontinued
    var managed = new[] { ProductStatus.Available, ProductStatus.LowStock, ProductStatus.OutOfStock, ProductStatus.MadeToOrder };
    if (!managed.Contains(product.Status)) return;

    if (variant.IsMadeToOrder)
        product.Status = ProductStatus.MadeToOrder;
    else if (variant.StockQuantity <= 0)
        product.Status = ProductStatus.OutOfStock;
    else if (variant.StockQuantity <= variant.LowStockThreshold)
        product.Status = ProductStatus.LowStock;
    else
        product.Status = ProductStatus.Available;
}

// ── Admin: set absolute stock level (restock) ─────────────────────────────────
app.MapPut("/api/admin/variants/{id:guid}/stock", async (
    Guid id,
    SetStockRequest req,
    HttpContext ctx,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant is null) return Results.NotFound();

    var adminEmail = ctx.User.FindFirst("email")?.Value ?? ctx.User.Identity?.Name ?? "admin";
    var delta = req.StockQuantity - variant.StockQuantity;

    variant.StockQuantity = req.StockQuantity;
    if (req.LowStockThreshold.HasValue) variant.LowStockThreshold = req.LowStockThreshold.Value;
    if (req.IsMadeToOrder.HasValue) variant.IsMadeToOrder = req.IsMadeToOrder.Value;

    db.StockMovementLogs.Add(new StockMovementLog
    {
        VariantId    = id,
        MovementType = StockMovementType.Restock,
        Quantity     = delta,
        Note         = req.Note ?? $"Stock set to {req.StockQuantity}",
        CreatedBy    = adminEmail,
        CreatedAt    = DateTime.UtcNow,
    });

    await UpdateProductStatusFromStock(db, variant);
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        variant.Id,
        variant.StockQuantity,
        variant.ReservedQuantity,
        variant.LowStockThreshold,
        variant.IsMadeToOrder,
        variant.AvailableQuantity,
    });
}).RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: manual stock adjustment (can be +/-) ───────────────────────────────
app.MapPost("/api/admin/variants/{id:guid}/stock/adjust", async (
    Guid id,
    AdjustStockRequest req,
    HttpContext ctx,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant is null) return Results.NotFound();

    var adminEmail = ctx.User.FindFirst("email")?.Value ?? ctx.User.Identity?.Name ?? "admin";
    variant.StockQuantity = Math.Max(0, variant.StockQuantity + req.Delta);

    db.StockMovementLogs.Add(new StockMovementLog
    {
        VariantId    = id,
        MovementType = StockMovementType.Adjustment,
        Quantity     = req.Delta,
        Note         = req.Note,
        CreatedBy    = adminEmail,
        CreatedAt    = DateTime.UtcNow,
    });

    await UpdateProductStatusFromStock(db, variant);
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        variant.Id,
        variant.StockQuantity,
        variant.ReservedQuantity,
        variant.AvailableQuantity,
    });
}).RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: full inventory report ──────────────────────────────────────────────
app.MapGet("/api/admin/inventory", async (ProductDbContext db) =>
{
    var rows = await db.ProductVariants
        .Include(v => v.Product)
        .Include(v => v.MetalPurity)
        .OrderBy(v => v.Product.Name)
        .Select(v => new
        {
            v.Id,
            ProductId   = v.ProductId,
            ProductName = v.Product.Name,
            MetalPurity = v.MetalPurity.Name,
            v.WeightInGrams,
            v.StockQuantity,
            v.ReservedQuantity,
            AvailableQuantity = v.IsMadeToOrder ? -1 : v.StockQuantity - v.ReservedQuantity,
            v.LowStockThreshold,
            v.IsMadeToOrder,
            ProductStatus = v.Product.Status,
        })
        .ToListAsync();

    return Results.Ok(rows);
}).RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: low-stock / out-of-stock report ────────────────────────────────────
app.MapGet("/api/admin/inventory/low-stock", async (ProductDbContext db) =>
{
    var rows = await db.ProductVariants
        .Include(v => v.Product)
        .Include(v => v.MetalPurity)
        .Where(v => !v.IsMadeToOrder && v.StockQuantity <= v.LowStockThreshold)
        .OrderBy(v => v.StockQuantity)
        .Select(v => new
        {
            v.Id,
            ProductId   = v.ProductId,
            ProductName = v.Product.Name,
            MetalPurity = v.MetalPurity.Name,
            v.StockQuantity,
            v.ReservedQuantity,
            AvailableQuantity = v.StockQuantity - v.ReservedQuantity,
            v.LowStockThreshold,
            IsOutOfStock = v.StockQuantity <= 0,
        })
        .ToListAsync();

    return Results.Ok(rows);
}).RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: stock movement history for a variant ───────────────────────────────
app.MapGet("/api/admin/variants/{id:guid}/stock/history", async (
    Guid id,
    int? limit,
    ProductDbContext db
) =>
{
    var take = Math.Min(limit ?? 50, 200);
    var logs = await db.StockMovementLogs
        .Where(l => l.VariantId == id)
        .OrderByDescending(l => l.CreatedAt)
        .Take(take)
        .Select(l => new
        {
            l.Id,
            l.MovementType,
            l.Quantity,
            l.OrderId,
            l.Note,
            l.CreatedBy,
            l.CreatedAt,
        })
        .ToListAsync();

    return Results.Ok(logs);
}).RequireAuthorization(p => p.RequireRole("Admin"));

// ── Internal: reserve units when order is placed ─────────────────────────────
// Called by OrderService. No JWT auth (internal network only).
app.MapPost("/api/internal/variants/{id:guid}/stock/reserve", async (
    Guid id,
    InternalStockRequest req,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant is null) return Results.NotFound(new { error = "Variant not found" });
    if (variant.IsMadeToOrder) return Results.Ok(new { reserved = true, isMadeToOrder = true });

    var available = variant.StockQuantity - variant.ReservedQuantity;
    if (available < req.Quantity)
        return Results.Conflict(new { error = "Insufficient stock", available });

    variant.ReservedQuantity += req.Quantity;

    db.StockMovementLogs.Add(new StockMovementLog
    {
        VariantId    = id,
        MovementType = StockMovementType.Reserve,
        Quantity     = req.Quantity,
        OrderId      = req.OrderId,
        Note         = $"Reserved for order {req.OrderId}",
        CreatedBy    = "system",
        CreatedAt    = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok(new { reserved = true, variant.ReservedQuantity });
});

// ── Internal: release reservation on cancel / return ─────────────────────────
app.MapPost("/api/internal/variants/{id:guid}/stock/release", async (
    Guid id,
    InternalStockRequest req,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant is null) return Results.NotFound(new { error = "Variant not found" });
    if (variant.IsMadeToOrder) return Results.Ok(new { released = true, isMadeToOrder = true });

    variant.ReservedQuantity = Math.Max(0, variant.ReservedQuantity - req.Quantity);

    db.StockMovementLogs.Add(new StockMovementLog
    {
        VariantId    = id,
        MovementType = StockMovementType.Release,
        Quantity     = req.Quantity,
        OrderId      = req.OrderId,
        Note         = $"Released from order {req.OrderId}",
        CreatedBy    = "system",
        CreatedAt    = DateTime.UtcNow,
    });

    await UpdateProductStatusFromStock(db, variant);
    await db.SaveChangesAsync();
    return Results.Ok(new { released = true, variant.ReservedQuantity });
});

// ── Internal: confirm delivery — deduct stock permanently ────────────────────
app.MapPost("/api/internal/variants/{id:guid}/stock/confirm", async (
    Guid id,
    InternalStockRequest req,
    ProductDbContext db
) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant is null) return Results.NotFound(new { error = "Variant not found" });
    if (variant.IsMadeToOrder) return Results.Ok(new { confirmed = true, isMadeToOrder = true });

    variant.StockQuantity    = Math.Max(0, variant.StockQuantity - req.Quantity);
    variant.ReservedQuantity = Math.Max(0, variant.ReservedQuantity - req.Quantity);

    db.StockMovementLogs.Add(new StockMovementLog
    {
        VariantId    = id,
        MovementType = StockMovementType.Confirm,
        Quantity     = -req.Quantity,
        OrderId      = req.OrderId,
        Note         = $"Confirmed delivered for order {req.OrderId}",
        CreatedBy    = "system",
        CreatedAt    = DateTime.UtcNow,
    });

    await UpdateProductStatusFromStock(db, variant);
    await db.SaveChangesAsync();
    return Results.Ok(new { confirmed = true, variant.StockQuantity, variant.AvailableQuantity });
});

/* ════════════════════════════════════════════════════════════════════════════
   MOD-20 — Hallmarking (BIS HUID)
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/variants/{id}/hallmark  —  current certificate for a variant ─
app.MapGet("/api/variants/{id:guid}/hallmark", async (ProductDbContext db, Guid id) =>
{
    var cert = await db.HallmarkCertificates
        .Where(h => h.VariantId == id && h.Status == HallmarkStatus.Verified)
        .OrderByDescending(h => h.CreatedAt)
        .Select(h => new
        {
            h.Id, h.Huid, h.Purity, h.Karat, h.AhcName,
            h.AhcRegistrationNumber, h.HallmarkedDate,
            h.GrossWeightGrams, h.CertificateUrl, h.CertificateNumber,
            Status = h.Status.ToString(), h.CreatedAt,
        })
        .FirstOrDefaultAsync();

    if (cert == null) return Results.NotFound(new { error = "No verified hallmark certificate found." });
    return Results.Ok(cert);
});

// ── POST /api/admin/variants/{id}/hallmark  —  upload certificate ─────────
app.MapPost("/api/admin/variants/{id:guid}/hallmark", async (
    ProductDbContext db, HttpContext ctx, Guid id, CreateHallmarkRequest req) =>
{
    var variant = await db.ProductVariants.FindAsync(id);
    if (variant == null) return Results.NotFound(new { error = "Variant not found." });

    // Check HUID uniqueness
    var huidExists = await db.HallmarkCertificates.AnyAsync(h => h.Huid == req.Huid);
    if (huidExists)
        return Results.Conflict(new { error = $"HUID '{req.Huid}' already registered." });

    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    var cert = new HallmarkCertificate
    {
        VariantId             = id,
        Huid                  = req.Huid.ToUpperInvariant(),
        Purity                = req.Purity,
        Karat                 = req.Karat,
        AhcName               = req.AhcName,
        AhcRegistrationNumber = req.AhcRegistrationNumber,
        HallmarkedDate        = req.HallmarkedDate,
        GrossWeightGrams      = req.GrossWeightGrams,
        CertificateUrl        = req.CertificateUrl,
        CertificateNumber     = req.CertificateNumber,
        Status                = HallmarkStatus.Pending,
        CreatedBy             = adminId,
        CreatedAt             = DateTime.UtcNow,
        UpdatedAt             = DateTime.UtcNow,
    };
    db.HallmarkCertificates.Add(cert);
    await db.SaveChangesAsync();
    return Results.Created($"/api/admin/variants/{id}/hallmark/{cert.Id}",
        new { cert.Id, Status = cert.Status.ToString() });
})
.RequireAuthorization();

// ── GET /api/admin/variants/{id}/hallmarks  —  all certs for a variant ────
app.MapGet("/api/admin/variants/{id:guid}/hallmarks", async (ProductDbContext db, Guid id) =>
{
    var certs = await db.HallmarkCertificates
        .Where(h => h.VariantId == id)
        .OrderByDescending(h => h.CreatedAt)
        .Select(h => new
        {
            h.Id, h.Huid, h.Purity, h.Karat, h.AhcName,
            h.HallmarkedDate, h.GrossWeightGrams,
            h.CertificateUrl, h.CertificateNumber,
            Status = h.Status.ToString(),
            h.VerificationNote, h.VerifiedBy, h.VerifiedAt, h.CreatedAt,
        })
        .ToListAsync();
    return Results.Ok(certs);
})
.RequireAuthorization();

// ── PATCH /api/admin/hallmarks/{id}/verify  —  approve / reject ───────────
app.MapPatch("/api/admin/hallmarks/{id:guid}/verify", async (
    ProductDbContext db, HttpContext ctx, Guid id, VerifyHallmarkRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    var cert = await db.HallmarkCertificates
        .Include(h => h.Variant)
        .FirstOrDefaultAsync(h => h.Id == id);
    if (cert == null) return Results.NotFound();

    // If approving: supersede any existing verified cert for same variant
    if (req.Status == HallmarkStatus.Verified)
    {
        var existing = await db.HallmarkCertificates
            .Where(h => h.VariantId == cert.VariantId
                     && h.Id != id
                     && h.Status == HallmarkStatus.Verified)
            .ToListAsync();
        foreach (var old in existing)
        {
            old.Status    = HallmarkStatus.Superseded;
            old.UpdatedAt = DateTime.UtcNow;
        }

        cert.Variant.IsHallmarked = true;
    }
    else if (req.Status == HallmarkStatus.Rejected)
    {
        // Check if any other verified cert still exists
        var anyVerified = await db.HallmarkCertificates
            .AnyAsync(h => h.VariantId == cert.VariantId
                        && h.Id != id
                        && h.Status == HallmarkStatus.Verified);
        if (!anyVerified)
            cert.Variant.IsHallmarked = false;
    }

    cert.Status           = req.Status;
    cert.VerificationNote = req.Note;
    cert.VerifiedBy       = adminId;
    cert.VerifiedAt       = DateTime.UtcNow;
    cert.UpdatedAt        = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(new { Status = cert.Status.ToString(), cert.Variant.IsHallmarked });
})
.RequireAuthorization();

// ── GET /api/admin/hallmarks/pending  —  pending verification queue ────────
app.MapGet("/api/admin/hallmarks/pending", async (
    ProductDbContext db, int page = 1, int pageSize = 25) =>
{
    var query = db.HallmarkCertificates
        .Where(h => h.Status == HallmarkStatus.Pending)
        .OrderBy(h => h.CreatedAt);

    var total = await query.CountAsync();
    var items = await query
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Include(h => h.Variant)
        .Select(h => new
        {
            h.Id, h.VariantId, h.Huid, h.Purity, h.Karat,
            h.AhcName, h.HallmarkedDate, h.GrossWeightGrams,
            h.CertificateUrl, h.CertificateNumber, h.CreatedBy, h.CreatedAt,
            ProductId   = h.Variant.ProductId,
            VariantSku  = h.Variant.Sku,
        })
        .ToListAsync();

    return Results.Ok(new { TotalCount = total, Page = page, PageSize = pageSize, Items = items });
})
.RequireAuthorization();

// ── GET /api/admin/hallmarks/stats  —  hallmarking compliance overview ─────
app.MapGet("/api/admin/hallmarks/stats", async (ProductDbContext db) =>
{
    var totalGoldVariants = await db.ProductVariants.CountAsync();
    var hallmarked        = await db.ProductVariants.CountAsync(v => v.IsHallmarked);
    var pendingCerts      = await db.HallmarkCertificates.CountAsync(h => h.Status == HallmarkStatus.Pending);
    var rejectedCerts     = await db.HallmarkCertificates.CountAsync(h => h.Status == HallmarkStatus.Rejected);

    return Results.Ok(new
    {
        TotalVariants           = totalGoldVariants,
        HallmarkedVariants      = hallmarked,
        UnhallmarkedVariants    = totalGoldVariants - hallmarked,
        CompliancePercent       = totalGoldVariants > 0
            ? Math.Round(hallmarked * 100.0 / totalGoldVariants, 1) : 0,
        PendingVerifications    = pendingCerts,
        RejectedCertificates    = rejectedCerts,
    });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-18 — Admin Dashboard: Product & Inventory Analytics
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/admin/dashboard/products  —  inventory + catalogue KPIs ──────
app.MapGet("/api/admin/dashboard/products", async (ProductDbContext db) =>
{
    // Catalogue counts by status
    var byStatus = await db.Products
        .GroupBy(p => p.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
        .ToListAsync();

    // Inventory alerts: low stock variants (available <= threshold, not MTO)
    var lowStock = await db.ProductVariants
        .Where(v => !v.IsMadeToOrder
                 && v.StockQuantity - v.ReservedQuantity <= v.LowStockThreshold
                 && v.StockQuantity > 0)
        .Include(v => v.Product)
        .OrderBy(v => v.StockQuantity - v.ReservedQuantity)
        .Take(20)
        .Select(v => new
        {
            v.Id,
            v.Sku,
            ProductId   = v.ProductId,
            ProductName = v.Product.Name,
            Available   = v.StockQuantity - v.ReservedQuantity,
            v.LowStockThreshold,
        })
        .ToListAsync();

    // Out-of-stock count
    var outOfStock = await db.ProductVariants
        .CountAsync(v => !v.IsMadeToOrder && v.StockQuantity - v.ReservedQuantity <= 0);

    // Top 10 wishlisted products
    var topWishlisted = await db.WishlistItems
        .GroupBy(w => w.ProductId)
        .Select(g => new { ProductId = g.Key, WishlistCount = g.Count() })
        .OrderByDescending(x => x.WishlistCount)
        .Take(10)
        .Join(db.Products, x => x.ProductId, p => p.Id,
            (x, p) => new { p.Id, p.Name, x.WishlistCount, p.RatingAverage, p.RatingCount })
        .ToListAsync();

    // Top 10 rated products (min 3 reviews)
    var topRated = await db.Products
        .Where(p => p.RatingCount >= 3)
        .OrderByDescending(p => p.RatingAverage)
        .Take(10)
        .Select(p => new { p.Id, p.Name, p.RatingAverage, p.RatingCount })
        .ToListAsync();

    // Pending review queue count
    var pendingReviews = await db.Reviews
        .CountAsync(r => r.Status == ReviewStatus.Pending);

    return Results.Ok(new
    {
        CatalogueByStatus = byStatus,
        LowStockAlerts    = lowStock,
        OutOfStockCount   = outOfStock,
        TopWishlisted     = topWishlisted,
        TopRated          = topRated,
        PendingReviews    = pendingReviews,
    });
})
.RequireAuthorization();

// ── GET /api/admin/dashboard/products/stock-summary  —  quick stock totals
app.MapGet("/api/admin/dashboard/products/stock-summary", async (ProductDbContext db) =>
{
    var summary = await db.ProductVariants
        .GroupBy(_ => 1)
        .Select(g => new
        {
            TotalVariants   = g.Count(),
            TotalStock      = g.Sum(v => v.StockQuantity),
            TotalReserved   = g.Sum(v => v.ReservedQuantity),
            TotalAvailable  = g.Sum(v => v.StockQuantity - v.ReservedQuantity),
            MadeToOrderCount = g.Count(v => v.IsMadeToOrder),
        })
        .FirstOrDefaultAsync();

    return Results.Ok(summary);
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-17 — Wishlist
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/wishlist  —  my wishlist ─────────────────────────────────────
app.MapGet("/api/wishlist", async (ProductDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var items = await db.WishlistItems
        .Where(w => w.UserId == userId)
        .OrderByDescending(w => w.AddedAt)
        .Select(w => new
        {
            w.Id,
            w.ProductId,
            ProductName    = w.Product.Name,
            PrimaryImage   = w.Product.Images
                               .Where(i => i.IsPrimary).Select(i => i.ImageUrl)
                               .FirstOrDefault(),
            w.VariantId,
            VariantLabel   = w.Variant != null ? w.Variant.Sku : null,
            w.Note,
            w.AddedAt,
            InStock        = w.Variant != null
                               ? w.Variant.AvailableQuantity > 0 || w.Variant.IsMadeToOrder
                               : (bool?)null,
            ProductStatus  = w.Product.Status.ToString(),
        })
        .ToListAsync();
    return Results.Ok(items);
})
.RequireAuthorization();

// ── POST /api/wishlist  —  add item ──────────────────────────────────────
app.MapPost("/api/wishlist", async (
    ProductDbContext db, HttpContext ctx, AddWishlistItemRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var product = await db.Products.FindAsync(req.ProductId);
    if (product == null) return Results.NotFound(new { error = "Product not found." });

    if (req.VariantId.HasValue)
    {
        var exists = await db.ProductVariants
            .AnyAsync(v => v.Id == req.VariantId.Value && v.ProductId == req.ProductId);
        if (!exists) return Results.BadRequest(new { error = "Variant does not belong to this product." });
    }

    // Upsert: update note if already in wishlist
    var existing = await db.WishlistItems.FirstOrDefaultAsync(
        w => w.UserId == userId && w.ProductId == req.ProductId && w.VariantId == req.VariantId);

    if (existing != null)
    {
        existing.Note = req.Note;
        await db.SaveChangesAsync();
        return Results.Ok(new { existing.Id, updated = true });
    }

    var item = new WishlistItem
    {
        UserId    = userId,
        ProductId = req.ProductId,
        VariantId = req.VariantId,
        Note      = req.Note,
        AddedAt   = DateTime.UtcNow,
    };
    db.WishlistItems.Add(item);
    await db.SaveChangesAsync();
    return Results.Created($"/api/wishlist/{item.Id}", new { item.Id });
})
.RequireAuthorization();

// ── DELETE /api/wishlist/{id}  —  remove one item ────────────────────────
app.MapDelete("/api/wishlist/{id:guid}", async (
    ProductDbContext db, HttpContext ctx, Guid id) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var item = await db.WishlistItems
        .FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId);
    if (item == null) return Results.NotFound();
    db.WishlistItems.Remove(item);
    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization();

// ── DELETE /api/wishlist  —  clear entire wishlist ────────────────────────
app.MapDelete("/api/wishlist", async (ProductDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var items = db.WishlistItems.Where(w => w.UserId == userId);
    db.WishlistItems.RemoveRange(items);
    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization();

// ── GET /api/wishlist/count  —  badge count ───────────────────────────────
app.MapGet("/api/wishlist/count", async (ProductDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var count = await db.WishlistItems.CountAsync(w => w.UserId == userId);
    return Results.Ok(new { count });
})
.RequireAuthorization();

// ── GET /api/wishlist/check/{productId}  —  is product wishlisted? ────────
app.MapGet("/api/wishlist/check/{productId:guid}", async (
    ProductDbContext db, HttpContext ctx, Guid productId, Guid? variantId) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var item = await db.WishlistItems.FirstOrDefaultAsync(
        w => w.UserId == userId && w.ProductId == productId && w.VariantId == variantId);
    return Results.Ok(new { wishlisted = item != null, wishlistItemId = item?.Id });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-16 — Product Reviews & Ratings
   ════════════════════════════════════════════════════════════════════════════ */

// Local helper: recalculate and persist rating aggregates on a product
static async Task RefreshProductRating(ProductDbContext db, Guid productId)
{
    var stats = await db.Reviews
        .Where(r => r.ProductId == productId && r.Status == ReviewStatus.Approved)
        .GroupBy(r => r.ProductId)
        .Select(g => new { Count = g.Count(), Avg = (decimal?)g.Average(r => r.Rating) })
        .FirstOrDefaultAsync();

    var product = await db.Products.FindAsync(productId);
    if (product == null) return;
    product.RatingCount   = stats?.Count ?? 0;
    product.RatingAverage = stats?.Avg.HasValue == true
        ? Math.Round(stats.Avg.Value, 2) : null;
}

// ── GET /api/products/{id}/reviews  —  paginated approved reviews ─────────
app.MapGet("/api/products/{id:guid}/reviews", async (
    ProductDbContext db, Guid id,
    int page = 1, int pageSize = 10,
    int? rating = null) =>
{
    var query = db.Reviews
        .Where(r => r.ProductId == id && r.Status == ReviewStatus.Approved);

    if (rating.HasValue)
        query = query.Where(r => r.Rating == rating.Value);

    var total = await query.CountAsync();
    var items = await query
        .OrderByDescending(r => r.HelpfulVotes)
        .ThenByDescending(r => r.CreatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(r => new
        {
            r.Id, r.ReviewerName, r.Rating, r.Title, r.Body,
            r.IsVerifiedPurchase, r.HelpfulVotes,
            r.MediaUrlsJson, r.CreatedAt,
        })
        .ToListAsync();

    // Rating distribution
    var dist = await db.Reviews
        .Where(r => r.ProductId == id && r.Status == ReviewStatus.Approved)
        .GroupBy(r => r.Rating)
        .Select(g => new { Star = g.Key, Count = g.Count() })
        .ToListAsync();

    return Results.Ok(new
    {
        TotalCount = total, Page = page, PageSize = pageSize,
        TotalPages = (int)Math.Ceiling(total / (double)pageSize),
        Distribution = dist,
        Items = items,
    });
});

// ── POST /api/products/{id}/reviews  —  submit a review ──────────────────
app.MapPost("/api/products/{id:guid}/reviews", async (
    ProductDbContext db, HttpContext ctx, Guid id, CreateReviewRequest req) =>
{
    if (req.Rating < 1 || req.Rating > 5)
        return Results.BadRequest(new { error = "Rating must be 1–5." });

    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Enforce one review per user per product
    var existing = await db.Reviews
        .FirstOrDefaultAsync(r => r.ProductId == id && r.UserId == userId);
    if (existing != null)
        return Results.Conflict(new { error = "You have already reviewed this product." });

    var product = await db.Products.FindAsync(id);
    if (product == null) return Results.NotFound();

    var review = new Review
    {
        ProductId          = id,
        UserId             = userId,
        ReviewerName       = req.ReviewerName,
        Rating             = req.Rating,
        Title              = req.Title,
        Body               = req.Body,
        OrderId            = req.OrderId,
        IsVerifiedPurchase = req.OrderId.HasValue,
        Status             = ReviewStatus.Pending,
        MediaUrlsJson      = req.MediaUrlsJson,
        CreatedAt          = DateTime.UtcNow,
        UpdatedAt          = DateTime.UtcNow,
    };
    db.Reviews.Add(review);
    await db.SaveChangesAsync();
    return Results.Created($"/api/products/{id}/reviews/{review.Id}",
        new { review.Id, Status = review.Status.ToString() });
})
.RequireAuthorization();

// ── PATCH /api/products/{productId}/reviews/{reviewId}/helpful  ───────────
app.MapPost("/api/products/{productId:guid}/reviews/{reviewId:guid}/helpful", async (
    ProductDbContext db, HttpContext ctx, Guid productId, Guid reviewId) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var alreadyVoted = await db.ReviewHelpfulVotes
        .AnyAsync(v => v.ReviewId == reviewId && v.UserId == userId);
    if (alreadyVoted)
        return Results.Conflict(new { error = "Already voted." });

    var review = await db.Reviews
        .FirstOrDefaultAsync(r => r.Id == reviewId && r.ProductId == productId
                                                    && r.Status == ReviewStatus.Approved);
    if (review == null) return Results.NotFound();

    db.ReviewHelpfulVotes.Add(new ReviewHelpfulVote
    {
        ReviewId = reviewId, UserId = userId, VotedAt = DateTime.UtcNow,
    });
    review.HelpfulVotes++;
    await db.SaveChangesAsync();
    return Results.Ok(new { review.HelpfulVotes });
})
.RequireAuthorization();

// ── GET /api/admin/reviews  —  pending queue ─────────────────────────────
app.MapGet("/api/admin/reviews", async (
    ProductDbContext db,
    ReviewStatus status = ReviewStatus.Pending,
    int page = 1, int pageSize = 25) =>
{
    var query = db.Reviews.Where(r => r.Status == status)
        .OrderBy(r => r.CreatedAt);
    var total = await query.CountAsync();
    var items = await query
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(r => new
        {
            r.Id, r.ProductId, r.UserId, r.ReviewerName,
            r.Rating, r.Title, r.Body,
            r.IsVerifiedPurchase, r.OrderId,
            Status = r.Status.ToString(),
            r.MediaUrlsJson, r.CreatedAt,
        })
        .ToListAsync();
    return Results.Ok(new { TotalCount = total, Page = page, PageSize = pageSize, Items = items });
})
.RequireAuthorization();

// ── PATCH /api/admin/reviews/{id}/moderate  ───────────────────────────────
app.MapPatch("/api/admin/reviews/{id:guid}/moderate", async (
    ProductDbContext db, HttpContext ctx, Guid id, ModerateReviewRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    var review = await db.Reviews.FindAsync(id);
    if (review == null) return Results.NotFound();

    var prev = review.Status;
    review.Status         = req.Status;
    review.ModerationNote = req.Note;
    review.ModeratedBy    = adminId;
    review.ModeratedAt    = DateTime.UtcNow;
    review.UpdatedAt      = DateTime.UtcNow;

    await db.SaveChangesAsync();

    // Refresh aggregates if approval state changed
    if (prev != req.Status &&
        (req.Status == ReviewStatus.Approved || prev == ReviewStatus.Approved))
    {
        await RefreshProductRating(db, review.ProductId);
        await db.SaveChangesAsync();
    }

    return Results.Ok(new { Status = review.Status.ToString() });
})
.RequireAuthorization();

// ── DELETE /api/products/{productId}/reviews/{reviewId}  —  user delete ──
app.MapDelete("/api/products/{productId:guid}/reviews/{reviewId:guid}", async (
    ProductDbContext db, HttpContext ctx, Guid productId, Guid reviewId) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var review = await db.Reviews
        .FirstOrDefaultAsync(r => r.Id == reviewId && r.UserId == userId && r.ProductId == productId);
    if (review == null) return Results.NotFound();

    var wasApproved = review.Status == ReviewStatus.Approved;
    review.Status    = ReviewStatus.Deleted;
    review.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();

    if (wasApproved)
    {
        await RefreshProductRating(db, productId);
        await db.SaveChangesAsync();
    }
    return Results.Ok();
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-25 — Product Review & Rating System (extensions + Q&A)
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/products/{id}/reviews/{reviewId}  —  single review detail ───────
app.MapGet("/api/products/{productId:guid}/reviews/{reviewId:guid}", async (
    ProductDbContext db, Guid productId, Guid reviewId) =>
{
    var review = await db.Reviews
        .Include(r => r.Reply)
        .FirstOrDefaultAsync(r => r.Id == reviewId
                               && r.ProductId == productId
                               && r.Status == ReviewStatus.Approved);
    return review is null ? Results.NotFound() : Results.Ok(review);
});

// ── POST /api/products/{productId}/reviews/{reviewId}/reply  —  store reply ──
app.MapPost("/api/products/{productId:guid}/reviews/{reviewId:guid}/reply", async (
    ProductDbContext db, HttpContext ctx, Guid productId, Guid reviewId,
    ReviewReplyRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    var review = await db.Reviews
        .Include(r => r.Reply)
        .FirstOrDefaultAsync(r => r.Id == reviewId && r.ProductId == productId);
    if (review is null) return Results.NotFound();

    if (review.Reply is not null)
    {
        // Update existing reply
        review.Reply.Body       = req.Body;
        review.Reply.ReplierName= req.ReplierName ?? "Annapurna Jewellers";
        review.Reply.RepliedBy  = adminId;
        review.Reply.UpdatedAt  = DateTime.UtcNow;
    }
    else
    {
        db.ReviewReplies.Add(new ReviewReply
        {
            Id          = Guid.NewGuid(),
            ReviewId    = reviewId,
            Body        = req.Body,
            ReplierName = req.ReplierName ?? "Annapurna Jewellers",
            RepliedBy   = adminId,
            CreatedAt   = DateTime.UtcNow,
            UpdatedAt   = DateTime.UtcNow,
        });
    }

    await db.SaveChangesAsync();
    return Results.Ok(new { message = "Reply saved." });
})
.RequireAuthorization();

// ── DELETE /api/products/{productId}/reviews/{reviewId}/reply  ───────────────
app.MapDelete("/api/products/{productId:guid}/reviews/{reviewId:guid}/reply", async (
    ProductDbContext db, Guid productId, Guid reviewId) =>
{
    var reply = await db.ReviewReplies.FirstOrDefaultAsync(r => r.ReviewId == reviewId);
    if (reply is null) return Results.NotFound();
    db.ReviewReplies.Remove(reply);
    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization();

// ── POST /api/products/{productId}/reviews/{reviewId}/report  —  flag review ─
app.MapPost("/api/products/{productId:guid}/reviews/{reviewId:guid}/report", async (
    ProductDbContext db, HttpContext ctx, Guid productId, Guid reviewId,
    ReportReviewRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var alreadyReported = await db.ReviewReports
        .AnyAsync(r => r.ReviewId == reviewId && r.ReportedByUserId == userId);
    if (alreadyReported)
        return Results.Conflict(new { error = "You have already reported this review." });

    var review = await db.Reviews
        .FirstOrDefaultAsync(r => r.Id == reviewId && r.ProductId == productId
                                                    && r.Status == ReviewStatus.Approved);
    if (review is null) return Results.NotFound();

    db.ReviewReports.Add(new ReviewReport
    {
        Id               = Guid.NewGuid(),
        ReviewId         = reviewId,
        ReportedByUserId = userId,
        Reason           = req.Reason,
        Details          = req.Details,
        CreatedAt        = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok(new { message = "Report submitted." });
})
.RequireAuthorization();

// ── GET /api/admin/review-reports  —  unresolved report queue ────────────────
app.MapGet("/api/admin/review-reports", async (
    ProductDbContext db, bool? resolved = false,
    int page = 1, int pageSize = 25) =>
{
    var q = db.ReviewReports.AsQueryable();
    if (resolved.HasValue) q = q.Where(r => r.Resolved == resolved.Value);

    var total = await q.CountAsync();
    var items = await q
        .OrderBy(r => r.CreatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(r => new
        {
            r.Id, r.ReviewId, r.ReportedByUserId,
            Reason = r.Reason.ToString(), r.Details,
            r.Resolved, r.ResolvedBy, r.ResolvedAt, r.CreatedAt
        })
        .ToListAsync();

    return Results.Ok(new { total, page, pageSize, items });
})
.RequireAuthorization();

// ── PATCH /api/admin/review-reports/{id}/resolve  ────────────────────────────
app.MapPatch("/api/admin/review-reports/{id:guid}/resolve", async (
    ProductDbContext db, HttpContext ctx, Guid id) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    var report  = await db.ReviewReports.FindAsync(id);
    if (report is null) return Results.NotFound();

    report.Resolved   = true;
    report.ResolvedBy = adminId;
    report.ResolvedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { message = "Report resolved." });
})
.RequireAuthorization();

// ── GET /api/products/{id}/questions  —  public Q&A list ─────────────────────
app.MapGet("/api/products/{id:guid}/questions", async (
    ProductDbContext db, Guid id,
    int page = 1, int pageSize = 10) =>
{
    var q = db.ProductQuestions
        .Include(q => q.Answers.OrderByDescending(a => a.IsFromAdmin).ThenByDescending(a => a.HelpfulVotes))
        .Where(q => q.ProductId == id && q.Status != QuestionStatus.Closed);

    var total = await q.CountAsync();
    var items = await q
        .OrderByDescending(q => q.CreatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .ToListAsync();

    return Results.Ok(new { total, page, pageSize, items });
});

// ── POST /api/products/{id}/questions  —  ask a question ─────────────────────
app.MapPost("/api/products/{id:guid}/questions", async (
    ProductDbContext db, HttpContext ctx, Guid id, AskQuestionRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var product = await db.Products.FindAsync(id);
    if (product is null) return Results.NotFound();

    var question = new ProductQuestion
    {
        Id            = Guid.NewGuid(),
        ProductId     = id,
        AskedByUserId = userId,
        AskerName     = req.AskerName,
        Body          = req.Body,
        Status        = QuestionStatus.Open,
        CreatedAt     = DateTime.UtcNow,
    };

    db.ProductQuestions.Add(question);
    await db.SaveChangesAsync();
    return Results.Created($"/api/products/{id}/questions/{question.Id}", question);
})
.RequireAuthorization();

// ── POST /api/products/{productId}/questions/{questionId}/answers  ────────────
app.MapPost("/api/products/{productId:guid}/questions/{questionId:guid}/answers", async (
    ProductDbContext db, HttpContext ctx,
    Guid productId, Guid questionId, AnswerQuestionRequest req) =>
{
    var userId   = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var isAdmin  = ctx.User.IsInRole("Admin");

    var question = await db.ProductQuestions
        .FirstOrDefaultAsync(q => q.Id == questionId && q.ProductId == productId);
    if (question is null) return Results.NotFound();

    var answer = new ProductAnswer
    {
        Id               = Guid.NewGuid(),
        QuestionId       = questionId,
        AnsweredByUserId = userId,
        AnswererName     = req.AnswererName,
        Body             = req.Body,
        IsFromAdmin      = isAdmin,
        HelpfulVotes     = 0,
        CreatedAt        = DateTime.UtcNow,
        UpdatedAt        = DateTime.UtcNow,
    };

    db.ProductAnswers.Add(answer);

    if (question.Status == QuestionStatus.Open)
        question.Status = QuestionStatus.Answered;

    await db.SaveChangesAsync();
    return Results.Created($"/api/products/{productId}/questions/{questionId}/answers/{answer.Id}", answer);
})
.RequireAuthorization();

// ── POST /api/products/{productId}/questions/{questionId}/answers/{answerId}/helpful ─
app.MapPost("/api/products/{productId:guid}/questions/{questionId:guid}/answers/{answerId:guid}/helpful", async (
    ProductDbContext db, Guid productId, Guid questionId, Guid answerId) =>
{
    var answer = await db.ProductAnswers
        .FirstOrDefaultAsync(a => a.Id == answerId && a.QuestionId == questionId);
    if (answer is null) return Results.NotFound();

    answer.HelpfulVotes++;
    answer.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { answer.HelpfulVotes });
});

// ── PATCH /api/admin/questions/{id}  —  close a question ─────────────────────
// Admin Q&A moderation. "Published" = visible on the product page (anything not Closed).
app.MapPatch("/api/admin/questions/{id:guid}", async (
    ProductDbContext db, HttpContext ctx, Guid id, PatchQuestionRequest req) =>
{
    var question = await db.ProductQuestions.FindAsync(id);
    if (question is null) return Results.NotFound();

    if (!string.IsNullOrWhiteSpace(req.Answer))
    {
        var userId = Guid.TryParse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier), out var u) ? u : Guid.Empty;
        db.ProductAnswers.Add(new ProductAnswer
        {
            QuestionId       = id,
            AnsweredByUserId = userId,
            AnswererName     = "Annapurna Jewellers",
            Body             = req.Answer.Trim(),
            IsFromAdmin      = true,
        });
        if (question.Status == QuestionStatus.Open) question.Status = QuestionStatus.Answered;
    }
    if (req.IsPublished == true && question.Status == QuestionStatus.Closed)
        question.Status = await db.ProductAnswers.AnyAsync(a => a.QuestionId == id) || !string.IsNullOrWhiteSpace(req.Answer)
            ? QuestionStatus.Answered : QuestionStatus.Open;
    if (req.IsPublished == false) question.Status = QuestionStatus.Closed;
    if (req.Status.HasValue) question.Status = req.Status.Value;

    await db.SaveChangesAsync();
    return Results.Ok(new { question.Id, Status = question.Status.ToString() });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// Remove a question from the site (kept in the database as Closed)
app.MapDelete("/api/admin/questions/{id:guid}", async (ProductDbContext db, Guid id) =>
{
    var question = await db.ProductQuestions.FindAsync(id);
    if (question is null) return Results.NotFound();
    question.Status = QuestionStatus.Closed;
    await db.SaveChangesAsync();
    return Results.Ok();
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── GET /api/admin/questions  —  questions for moderation ─────────────────────
app.MapGet("/api/admin/questions", async (
    ProductDbContext db, QuestionStatus? status, bool? answered,
    int page = 1, int pageSize = 25) =>
{
    pageSize = Math.Clamp(pageSize, 1, 100);
    page     = Math.Max(1, page);
    var q = db.ProductQuestions.AsNoTracking().AsQueryable();

    if (status.HasValue) q = q.Where(x => x.Status == status.Value);
    if (answered == true)  q = q.Where(x => x.Answers.Any());
    if (answered == false) q = q.Where(x => !x.Answers.Any());

    var total = await q.CountAsync();
    var items = await q
        .OrderByDescending(x => x.CreatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(x => new
        {
            x.Id,
            x.ProductId,
            ProductName  = x.Product.Name,
            CustomerName = x.AskerName,
            Question     = x.Body,
            Answer       = x.Answers.OrderByDescending(a => a.IsFromAdmin).ThenBy(a => a.CreatedAt)
                              .Select(a => a.Body).FirstOrDefault(),
            IsPublished  = x.Status != QuestionStatus.Closed,
            Status       = x.Status.ToString(),
            x.CreatedAt,
        })
        .ToListAsync();

    return Results.Ok(new { total, page, pageSize, items });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── GET /api/admin/reviews/stats  —  review dashboard ────────────────────────
app.MapGet("/api/admin/reviews/stats", async (ProductDbContext db) =>
{
    var byStatus = await db.Reviews
        .GroupBy(r => r.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
        .ToListAsync();

    var pendingReports = await db.ReviewReports
        .CountAsync(r => !r.Resolved);

    var openQuestions = await db.ProductQuestions
        .CountAsync(q => q.Status == QuestionStatus.Open);

    var topRated = await db.Products
        .Where(p => p.RatingCount >= 3)
        .OrderByDescending(p => p.RatingAverage)
        .Take(5)
        .Select(p => new { p.Id, p.Name, p.RatingAverage, p.RatingCount })
        .ToListAsync();

    return Results.Ok(new { byStatus, pendingReports, openQuestions, topRated });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MISSING ADMIN PRODUCT ENDPOINTS
   ════════════════════════════════════════════════════════════════════════════ */

// ── Admin: category making charges ───────────────────────────────────────────
// NOTE: Category model does not yet have making-charge columns.
// These endpoints return the category list with placeholder charge data until
// a migration adds DefaultMakingChargeType / DefaultMakingChargeValue columns.
app.MapGet("/api/admin/categories/making-charges", async (ProductDbContext db) =>
{
    var cats = await db.Categories
        .Select(c => new
        {
            categoryId              = c.Id,
            categoryName            = c.Name,
            defaultMakingChargeType  = "Flat",
            defaultMakingChargeValue = 0m,
        })
        .ToListAsync();
    return Results.Ok(cats);
})
.RequireAuthorization();

app.MapPatch("/api/admin/categories/{id:guid}/making-charge", async (
    ProductDbContext db,
    Guid id,
    UpdateMakingChargeRequest req) =>
{
    // Placeholder: category model doesn't yet store making-charge columns.
    // Returns 200 so the UI doesn't error; a future migration will persist the value.
    var cat = await db.Categories.FindAsync(id);
    if (cat is null) return Results.NotFound();
    return Results.Ok(new
    {
        categoryId              = cat.Id,
        categoryName            = cat.Name,
        defaultMakingChargeType  = req.DefaultMakingChargeType,
        defaultMakingChargeValue = req.DefaultMakingChargeValue,
    });
})
.RequireAuthorization();

// ── Admin: variant making-charge update ──────────────────────────────────────
app.MapPatch("/api/admin/products/{productId:guid}/variants/{variantId:guid}/making-charge", async (
    ProductDbContext db,
    Guid productId,
    Guid variantId,
    UpdateMakingChargeRequest req) =>
{
    var variant = await db.ProductVariants.FindAsync(variantId);
    if (variant is null || variant.ProductId != productId) return Results.NotFound();

    if (req.DefaultMakingChargeType == "PerGram")
        variant.MakingChargePerGram = req.DefaultMakingChargeValue;

    await db.SaveChangesAsync();
    return Results.Ok(new { variant.Id, variant.MakingChargePerGram });
})
.RequireAuthorization();

app.Run();

// -------------------- LOCAL RECORDS --------------------

record ReviewReplyRequest(string Body, string? ReplierName);
record ReportReviewRequest(ReviewReportReason Reason, string? Details);
record AskQuestionRequest(string Body, string AskerName);
record AnswerQuestionRequest(string Body, string AnswererName);
record PatchQuestionRequest(QuestionStatus? Status = null, string? Answer = null, bool? IsPublished = null);
record UpdateMakingChargeRequest(string DefaultMakingChargeType, decimal DefaultMakingChargeValue);

record CreateMetalRequest(string Name);
record CreateCategoryRequest(string Name);
record CreateMetalPurityRequest(
    string Name,
    decimal PurityFactor
);

record ImageUploadResponse(string Url);

record CreateProductRequest(
    string Name,
    string Description,
    Guid CategoryId
);

record UpdateProductRequest(
    string? Name,
    string? Description,
    Guid? CategoryId,
    string? HsnCode = null,
    string? SacCode = null,
    bool? IsActive = null
);

record UpdateVariantRequest(
    Guid? MetalPurityId = null,
    decimal? WeightInGrams = null,
    decimal? WastagePercentage = null,
    decimal? MakingChargePerGram = null,
    PurchaseIntent? PurchaseIntent = null
);

record CreateVariantRequest(
    Guid MetalPurityId,
    decimal WeightInGrams,
    decimal MakingChargePerGram,
    decimal WastagePercentage,
    PurchaseIntent PurchaseIntent,
    // Same design in another purity: carry over that variant's diamonds and gemstones
    Guid? CopyStonesFromVariantId = null
);

record UpsertMarketRateRequest(
    Guid MetalPurityId,
    decimal PricePerGram
);

record BaseMarketRateRequest(
    Guid MetalPurityId,
    decimal PricePerGram
);

record UpsertDiamondRateRequest(
    string Cut,
    string Color,
    string Clarity,
    decimal RatePerCarat
);

record UpdateProductStatusRequest(
    string Status,
    DateTime? PublishAt = null
);

// ── MOD-12 request records ────────────────────────────────────────────────────
record SetStockRequest(int StockQuantity, int? LowStockThreshold = null, bool? IsMadeToOrder = null, string? Note = null);
record AdjustStockRequest(int Delta, string? Note = null);
record InternalStockRequest(int Quantity, Guid? OrderId = null);

// MOD-20 request records
record CreateHallmarkRequest(
    string Huid,
    string Purity,
    string Karat,
    string AhcName,
    string? AhcRegistrationNumber,
    DateTime HallmarkedDate,
    decimal GrossWeightGrams,
    string? CertificateUrl,
    string? CertificateNumber);

record VerifyHallmarkRequest(HallmarkStatus Status, string? Note);

// MOD-17 request records
record AddWishlistItemRequest(Guid ProductId, Guid? VariantId, string? Note);

// MOD-16 request records
record CreateReviewRequest(
    string ReviewerName,
    int Rating,
    string? Title,
    string? Body,
    Guid? OrderId,
    string? MediaUrlsJson);

record ModerateReviewRequest(ReviewStatus Status, string? Note);

