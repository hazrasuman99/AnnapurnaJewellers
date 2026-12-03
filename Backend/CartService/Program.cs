using System.Security.Claims;
using CartService.Data;
using CartService.DTOs;
using CartService.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// ── Database ─────────────────────────────────────────────────────────────────
builder.Services.AddDbContext<CartDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// ── HTTP client for ProductService ───────────────────────────────────────────
builder.Services.AddHttpClient("ProductService", client =>
{
    client.BaseAddress = new Uri(
        builder.Configuration["Services:ProductServiceUrl"]
        ?? "http://localhost:5001");
    client.Timeout = TimeSpan.FromSeconds(10);
});

// ── Services ─────────────────────────────────────────────────────────────────
builder.Services.AddScoped<CartPriceService>();

// ── JWT auth ─────────────────────────────────────────────────────────────────
var jwtSection = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer              = jwtSection["Issuer"],
            ValidAudience            = jwtSection["Audience"],
            IssuerSigningKey         = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSection["SecretKey"]!))
        };
    });
builder.Services.AddAuthorization();

// ── Swagger ───────────────────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "Annapurna Cart API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name   = "Authorization",
        Type   = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = "bearer",
        In     = Microsoft.OpenApi.Models.ParameterLocation.Header
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                    { Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseAuthorization();

// ── Helper: resolve caller identity ─────────────────────────────────────────
static (Guid? userId, string sessionId) ResolveIdentity(HttpContext ctx)
{
    // X-Session-Id header carries the browser-generated UUID (guest + logged-in)
    var sessionId = ctx.Request.Headers["X-Session-Id"].FirstOrDefault()
        ?? ctx.Request.Query["sessionId"].FirstOrDefault()
        ?? "unknown";

    Guid? userId = null;
    if (ctx.User.Identity?.IsAuthenticated == true)
    {
        var sub = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)
               ?? ctx.User.FindFirstValue("sub");
        if (Guid.TryParse(sub, out var uid)) userId = uid;
    }

    return (userId, sessionId);
}

// ═══════════════════════════════════════════════════════════════════════════════
//  GET /api/cart  — view current cart
// ═══════════════════════════════════════════════════════════════════════════════
app.MapGet("/api/cart", async (HttpContext ctx, CartPriceService svc) =>
{
    var (userId, sessionId) = ResolveIdentity(ctx);
    var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
    var dto  = await svc.BuildCartDtoAsync(cart);
    return Results.Ok(dto);
})
.WithTags("Cart")
.WithSummary("Get current cart (guest or authenticated)");

// ═══════════════════════════════════════════════════════════════════════════════
//  POST /api/cart/items  — add item to cart
// ═══════════════════════════════════════════════════════════════════════════════
app.MapPost("/api/cart/items", async (
    AddToCartRequest req,
    HttpContext ctx,
    CartPriceService svc) =>
{
    if (req.ProductVariantId == Guid.Empty)
        return Results.BadRequest(new { error = "ProductVariantId is required." });
    if (req.Quantity < 1)
        return Results.BadRequest(new { error = "Quantity must be at least 1." });

    var (userId, sessionId) = ResolveIdentity(ctx);

    try
    {
        var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
        var item = await svc.AddItemAsync(cart, req);
        var dto  = await svc.BuildCartDtoAsync(cart);
        return Results.Ok(dto);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
})
.WithTags("Cart")
.WithSummary("Add a product variant to cart (PRD MOD-07: sets 15-min price lock)");

// ═══════════════════════════════════════════════════════════════════════════════
//  PUT /api/cart/items/{itemId}  — update quantity
// ═══════════════════════════════════════════════════════════════════════════════
app.MapPut("/api/cart/items/{itemId:guid}", async (
    Guid itemId,
    UpdateCartItemRequest req,
    HttpContext ctx,
    CartPriceService svc) =>
{
    var (userId, sessionId) = ResolveIdentity(ctx);
    var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
    var item = await svc.UpdateItemAsync(cart.Id, itemId, req.Quantity);

    if (item == null && req.Quantity > 0)
        return Results.NotFound(new { error = "Cart item not found." });

    var dto = await svc.BuildCartDtoAsync(cart);
    return Results.Ok(dto);
})
.WithTags("Cart")
.WithSummary("Update quantity of a cart item (set to 0 to remove)");

// ═══════════════════════════════════════════════════════════════════════════════
//  DELETE /api/cart/items/{itemId}  — remove item
// ═══════════════════════════════════════════════════════════════════════════════
app.MapDelete("/api/cart/items/{itemId:guid}", async (
    Guid itemId,
    HttpContext ctx,
    CartPriceService svc) =>
{
    var (userId, sessionId) = ResolveIdentity(ctx);
    var cart    = await svc.GetOrCreateCartAsync(sessionId, userId);
    var removed = await svc.RemoveItemAsync(cart.Id, itemId);

    if (!removed)
        return Results.NotFound(new { error = "Cart item not found." });

    var dto = await svc.BuildCartDtoAsync(cart);
    return Results.Ok(dto);
})
.WithTags("Cart")
.WithSummary("Remove a specific item from cart");

// ═══════════════════════════════════════════════════════════════════════════════
//  DELETE /api/cart  — clear entire cart
// ═══════════════════════════════════════════════════════════════════════════════
app.MapDelete("/api/cart", async (HttpContext ctx, CartPriceService svc) =>
{
    var (userId, sessionId) = ResolveIdentity(ctx);
    var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
    await svc.ClearCartAsync(cart.Id);
    return Results.Ok(new { message = "Cart cleared." });
})
.WithTags("Cart")
.WithSummary("Clear all items from cart");

// ═══════════════════════════════════════════════════════════════════════════════
//  POST /api/cart/merge  — merge guest cart into authenticated user cart
//  PRD MOD-07: called immediately after login/register
// ═══════════════════════════════════════════════════════════════════════════════
app.MapPost("/api/cart/merge", async (
    MergeCartRequest req,
    HttpContext ctx,
    CartPriceService svc) =>
{
    if (ctx.User.Identity?.IsAuthenticated != true)
        return Results.Unauthorized();

    var sub = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)
           ?? ctx.User.FindFirstValue("sub");
    if (!Guid.TryParse(sub, out var userId))
        return Results.Unauthorized();

    if (string.IsNullOrWhiteSpace(req.GuestSessionId))
        return Results.BadRequest(new { error = "GuestSessionId is required." });

    await svc.MergeAsync(req.GuestSessionId, userId);

    // Return merged cart
    var sessionId = ctx.Request.Headers["X-Session-Id"].FirstOrDefault() ?? req.GuestSessionId;
    var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
    var dto  = await svc.BuildCartDtoAsync(cart);
    return Results.Ok(dto);
})
.RequireAuthorization()
.WithTags("Cart")
.WithSummary("Merge guest cart into logged-in user cart (call after login)");

// ═══════════════════════════════════════════════════════════════════════════════
//  GET /api/cart/count  — lightweight item count for nav badge
// ═══════════════════════════════════════════════════════════════════════════════
app.MapGet("/api/cart/count", async (HttpContext ctx, CartPriceService svc) =>
{
    var (userId, sessionId) = ResolveIdentity(ctx);
    var cart = await svc.GetOrCreateCartAsync(sessionId, userId);
    var count = cart.Items.Sum(i => i.Quantity);
    return Results.Ok(new { itemCount = count });
})
.WithTags("Cart")
.WithSummary("Returns item count for the cart badge in the nav");

// ═══════════════════════════════════════════════════════════════════════════════
//  Run migrations on startup
// ═══════════════════════════════════════════════════════════════════════════════
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<CartDbContext>();
    await db.Database.MigrateAsync();
}

app.Run();
