using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ProductService.Data;
using ProductService.Models;
using System.Text;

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

// -------------------- DATABASE --------------------
builder.Services.AddDbContext<ProductDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
);

// -------------------- SWAGGER --------------------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// -------------------- APP --------------------
var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseAuthentication();
app.UseAuthorization();
app.UseStaticFiles();

// -------------------- MINIMAL APIs --------------------

// GET: /api/products
app.MapGet("/api/products", async (ProductDbContext db) =>
{
    var products = await db.Products
        .Include(p => p.Category)
        .Include(p => p.Variants)
            .ThenInclude(v => v.Metal)
        .Include(p => p.Images)
        .ToListAsync();

    return Results.Ok(products);
}).AllowAnonymous();


// GET: /api/products/{id}
app.MapGet("/api/products/{id:guid}", async (Guid id, ProductDbContext db) =>
{
    var product = await db.Products
        .Include(p => p.Category)
        .Include(p => p.Variants)
            .ThenInclude(v => v.Metal)
        .Include(p => p.Images)
        .FirstOrDefaultAsync(p => p.Id == id);

    return product is null
        ? Results.NotFound(new { Message = "Product not found" })
        : Results.Ok(product);
}).AllowAnonymous();


// POST: /api/products
app.MapPost("/api/products", async (Product product, ProductDbContext db) =>
{
    product.Id = Guid.NewGuid();

    foreach (var variant in product.Variants)
    {
        variant.Id = Guid.NewGuid();
    }

    foreach (var image in product.Images)
    {
        image.Id = Guid.NewGuid();
    }

    db.Products.Add(product);
    await db.SaveChangesAsync();

    return Results.Created($"/api/products/{product.Id}", product);

}).RequireAuthorization(policy => policy.RequireRole("Admin"));


// PUT: /api/products/{id}
app.MapPut("/api/products/{id:guid}", async (Guid id, Product updated, ProductDbContext db) =>
{
    var existing = await db.Products
        .Include(p => p.Variants)
        .Include(p => p.Images)
        .FirstOrDefaultAsync(p => p.Id == id);

    if (existing is null)
        return Results.NotFound(new { Message = "Product not found" });

    existing.Name = updated.Name;
    existing.Description = updated.Description;
    existing.CategoryId = updated.CategoryId;

    await db.SaveChangesAsync();
    return Results.Ok(existing);

}).RequireAuthorization(policy => policy.RequireRole("Admin"));


// DELETE: /api/products/{id}
app.MapDelete("/api/products/{id:guid}", async (Guid id, ProductDbContext db) =>
{
    var product = await db.Products.FindAsync(id);
    if (product is null)
        return Results.NotFound();

    db.Products.Remove(product);
    await db.SaveChangesAsync();

    return Results.NoContent();

}).RequireAuthorization(policy => policy.RequireRole("Admin"));


// -------------------- SEED --------------------
ProductSeeder.SeedInitialData(app);

app.Run();
