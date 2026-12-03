using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using ProductService.Data;
using ProductService.Data.Enums;
using ProductService.DTOs;
using ProductService.Models;
using ProductService.Service;
using System;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

// -------------------- BUILDER --------------------
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",
                "http://localhost:5174"
            )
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

    var products = await query
        .Select(p => new ProductListItemDto
        {
            ProductId = p.Id,
            Name = p.Name,
            Category = p.Category.Name,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            StartingPrice = p.Variants
                .OrderBy(v => v.FinalPrice)
                .Select(v => v.FinalPrice)
                .First()
        })
        .ToListAsync();

    return Results.Ok(products);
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

    var dto = new ProductDetailsDto
    {
        ProductId = product.Id,
        Name = product.Name,
        Description = product.Description,
        Category = product.Category.Name,
        Images = product.Images
            .OrderByDescending(i => i.IsPrimary)
            .Select(i => i.ImageUrl)
            .ToList(),
        Variants = product.Variants.Select(v => new ProductVariantDto
        {
            VariantId = v.Id,
            MetalName = v.MetalPurity.Metal.Name,
            PurityName = v.MetalPurity.Name,
            WeightInGrams = v.WeightInGrams,
            PurchaseIntent = v.PurchaseIntent,
            FinalPrice = v.FinalPrice
        }).ToList()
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
        MetalRate = metalRatePerGram,
        MakingCharge = makingCharge,
        HsnCode = variant.Product.HsnCode,
        SacCode = variant.Product.SacCode,
        PurchaseIntent = (int)variant.PurchaseIntent,
        FinalPrice = variant.FinalPrice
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
        PurchaseIntent = req.PurchaseIntent
    };

    variant.FinalPrice = PriceCalculator.Calculate(db, variant);

    db.ProductVariants.Add(variant);
    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/products/{productId}/variants/{variant.Id}",
        variant);

})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapPost("/api/admin/market-rates", async (
    BaseMarketRateRequest req,
    ProductDbContext db,
    MarketRateService marketRateService,
    PriceRefreshService priceRefreshService
) =>
{
    var purity = await db.MetalPurities
        .Include(p => p.Metal)
        .FirstOrDefaultAsync(p => p.Id == req.MetalPurityId);

    if (purity == null)
        return Results.NotFound("Metal purity not found");

    // 🟡 GOLD → base pricing + refresh
    if (purity.Metal.Name == "Gold")
    {
        await marketRateService.UpdateBasePurityRateAsync(
            req.MetalPurityId,
            req.PricePerGram
        );

        await priceRefreshService
            .RefreshPricesForBasePurityAsync(req.MetalPurityId);

        return Results.Ok("Gold base price updated and variants refreshed");
    }

    // ⚪ SILVER / 💎 DIAMOND → manual pricing only
    var rate = await db.MarketRates
        .FirstOrDefaultAsync(r => r.MetalPurityId == req.MetalPurityId);

    if (rate == null)
    {
        rate = new MarketRate
        {
            Id = Guid.NewGuid(),
            MetalPurityId = req.MetalPurityId
        };
        db.MarketRates.Add(rate);
    }

    rate.PricePerGram = req.PricePerGram;
    rate.UpdatedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();

    return Results.Ok($"{purity.Metal.Name} price updated manually");
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapGet("/api/products/search", async (
    string? q,
    Guid? categoryId,
    Guid? metalId,
    ProductDbContext db
) =>
{
    var query = db.Products.AsQueryable();

    if (!string.IsNullOrWhiteSpace(q))
        query = query.Where(p =>
            p.Name.ToLower().Contains(q.ToLower()));

    if (categoryId.HasValue)
        query = query.Where(p => p.CategoryId == categoryId);

    if (metalId.HasValue)
        query = query.Where(p =>
            p.Variants.Any(v => v.MetalPurity.MetalId == metalId));

    var result = await query
        .Select(p => new ProductListItemDto
        {
            ProductId = p.Id,
            Name = p.Name,
            Category = p.Category.Name,
            PrimaryImageUrl = p.Images
                .Where(i => i.IsPrimary)
                .Select(i => i.ImageUrl)
                .FirstOrDefault() ?? "",
            StartingPrice = p.Variants.Min(v => v.FinalPrice)
        })
        .ToListAsync();

    return Results.Ok(result);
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
});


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
});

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




// -------------------- SEED (DEV ONLY) --------------------
if (app.Environment.IsDevelopment())
{
    ProductSeeder.SeedInitialData(app);
}

app.Run();

// -------------------- LOCAL RECORDS --------------------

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
    string Name,
    string Description,
    Guid CategoryId
);

record CreateVariantRequest(
    Guid MetalPurityId,
    decimal WeightInGrams,
    decimal MakingChargePerGram,
    PurchaseIntent PurchaseIntent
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



