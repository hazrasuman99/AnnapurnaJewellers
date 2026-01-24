using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using ProductService.Data;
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
        MakingChargePerGram = req.MakingChargePerGram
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
                MakingChargePerGram = dto.MakingChargePerGram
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
    decimal MakingChargePerGram
);

record UpsertMarketRateRequest(
    Guid MetalPurityId,
    decimal PricePerGram
);

record BaseMarketRateRequest(
    Guid MetalPurityId,
    decimal PricePerGram
);



