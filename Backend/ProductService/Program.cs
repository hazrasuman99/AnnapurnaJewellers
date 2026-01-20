using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using ProductService.Data;
using ProductService.Models;
using ProductService.Service;
using System.Net.Http.Headers;

// -------------------- BUILDER --------------------
var builder = WebApplication.CreateBuilder(args);

// -------------------- AUTH --------------------
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = "http://localhost:5002"; // UserService
        options.RequireHttpsMetadata = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateAudience = false,
            ValidateIssuer = true
        };
    });

builder.Services.AddAuthorization();

// -------------------- HTTP CLIENT (ImageService) --------------------
builder.Services.AddHttpClient("ImageService", (sp, client) =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    client.BaseAddress = new Uri(config["Services:ImageService"]!);
});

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
    // 1️⃣ Validate product
    var productExists = await db.Products.AnyAsync(p => p.Id == productId);
    if (!productExists)
        return Results.NotFound("Product not found");

    // 2️⃣ Load MetalPurity
    var purity = await db.MetalPurities
        .Include(mp => mp.Metal)
        .FirstOrDefaultAsync(mp => mp.Id == req.MetalPurityId);

    if (purity == null)
        return Results.NotFound("Metal purity not found");

    // 3️⃣ Load latest MarketRate for this purity
    var marketRate = await db.MarketRates
        .Where(mr => mr.MetalPurityId == purity.Id)
        .OrderByDescending(mr => mr.UpdatedAt)
        .FirstOrDefaultAsync();

    if (marketRate == null)
        return Results.Problem("Market rate not available");

    // 4️⃣ Create variant
    var variant = new ProductVariant
    {
        Id = Guid.NewGuid(),
        ProductId = productId,
        MetalPurityId = purity.Id,
        WeightInGrams = req.WeightInGrams,
        MakingChargePerGram = req.MakingChargePerGram
    };

    // 5️⃣ Calculate final price (purity-aware)
    variant.FinalPrice =
        PriceCalculator.Calculate(variant, marketRate);

    db.ProductVariants.Add(variant);
    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/products/{productId}/variants/{variant.Id}",
        variant);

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

