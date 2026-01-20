using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using ProductService.Data;
using ProductService.Models;
using ProductService.Service;
using System.Net.Http.Headers;
using System.Text;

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
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)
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

    var purity = await db.MetalPurities
        .Include(p => p.Metal)
        .FirstOrDefaultAsync(p => p.Id == req.MetalPurityId);

    if (purity == null)
        return Results.NotFound("Metal purity not found");

    var rate = await db.MarketRates
        .FirstOrDefaultAsync(r => r.MetalPurityId == req.MetalPurityId);

    if (rate == null)
        return Results.BadRequest("Market rate not set for this purity");

    var variant = new ProductVariant
    {
        Id = Guid.NewGuid(),
        ProductId = productId,
        MetalPurityId = req.MetalPurityId,
        WeightInGrams = req.WeightInGrams,
        MakingChargePerGram = req.MakingChargePerGram
    };

    variant.FinalPrice = PriceCalculator.Calculate(variant, rate);

    db.ProductVariants.Add(variant);
    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/products/{productId}/variants/{variant.Id}",
        variant);

})
.RequireAuthorization(policy => policy.RequireRole("Admin"));


//app.MapPost("/api/market-rates", async (
//    UpsertMarketRateRequest req,
//    ProductDbContext db,
//    PriceRefreshService priceRefreshService) =>
//{
//    var purity = await db.MetalPurities
//        .FirstOrDefaultAsync(p => p.Id == req.MetalPurityId);

//    if (purity == null)
//        return Results.NotFound("Metal purity not found");

//    var rate = await db.MarketRates
//        .FirstOrDefaultAsync(r => r.MetalPurityId == req.MetalPurityId);

//    if (rate == null)
//    {
//        rate = new MarketRate
//        {
//            Id = Guid.NewGuid(),
//            MetalPurityId = req.MetalPurityId,
//            PricePerGram = req.PricePerGram,
//            UpdatedAt = DateTime.UtcNow
//        };

//        db.MarketRates.Add(rate);
//    }
//    else
//    {
//        rate.PricePerGram = req.PricePerGram;
//        rate.UpdatedAt = DateTime.UtcNow;
//    }

//    await db.SaveChangesAsync();

//    // 🔁 Refresh dependent variant prices
//    await priceRefreshService
//        .RefreshPricesForBasePurityAsync(rate.MetalPurityId);

//    return Results.Ok(rate);

//})
//.RequireAuthorization(policy => policy.RequireRole("Admin"));


app.MapPost("/api/market-rates/base", async (
    BaseMarketRateRequest req,
    MarketRateService marketRateService,
    PriceRefreshService priceRefreshService
) =>
{
    await marketRateService.UpdateBasePurityRateAsync(
        req.BasePurityId,
        req.PricePerGram);

    // 🔁 Refresh all variant prices affected
    await priceRefreshService
        .RefreshPricesForBasePurityAsync (req.BasePurityId);

    return Results.Ok("Market rates updated and variants refreshed");

})
.RequireAuthorization(policy => policy.RequireRole("Admin"));



// -------------------- SEED (DEV ONLY) --------------------
if (app.Environment.IsDevelopment())
{
    ProductSeeder.SeedInitialData(app);
}

app.Run();

// -------------------- LOCAL RECORDS --------------------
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
    Guid BasePurityId,
    decimal PricePerGram
);



