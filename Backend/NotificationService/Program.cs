using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using NotificationService.BackgroundJobs;
using NotificationService.Channels;
using NotificationService.Data;
using NotificationService.DTOs;
using NotificationService.Models;
using NotificationService.Services;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// ── Database ──────────────────────────────────────────────────────────────────
builder.Services.AddDbContext<NotificationDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("NotificationDb")));

// ── Channels ──────────────────────────────────────────────────────────────────
builder.Services.AddScoped<IEmailChannel,     SmtpEmailChannel>();
builder.Services.AddScoped<IWhatsAppChannel,  StubWhatsAppChannel>(); // replaced by MOD-22

// ── Core services ─────────────────────────────────────────────────────────────
builder.Services.AddScoped<NotificationDispatcher>();

// ── Background retry worker (FR-25-20) ───────────────────────────────────────
builder.Services.AddHostedService<NotificationRetryWorker>();

// ── Auth (JWT, same secret as other services) ─────────────────────────────────
var jwtKey = builder.Configuration["Jwt:Key"] ?? "CHANGE_ME_IN_PRODUCTION";
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer           = false,
            ValidateAudience         = false
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// ── Auto-migrate on startup ───────────────────────────────────────────────────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<NotificationDbContext>();
    db.Database.Migrate();
}

app.UseSwagger();
app.UseSwaggerUI();
app.UseAuthentication();
app.UseAuthorization();

// ═════════════════════════════════════════════════════════════════════════════
//  ENDPOINTS
// ═════════════════════════════════════════════════════════════════════════════

// ── POST /api/notifications/send ─────────────────────────────────────────────
// Called by other microservices (OrderService, UserService, etc.) to send a
// notification. No auth required from internal callers — protect at network
// level (internal VPC / API gateway).
app.MapPost("/api/notifications/send", async (
    SendNotificationRequest req,
    NotificationDispatcher dispatcher) =>
{
    if (string.IsNullOrWhiteSpace(req.EventType))
        return Results.BadRequest(new { error = "EventType is required." });

    if (string.IsNullOrWhiteSpace(req.RecipientEmail))
        return Results.BadRequest(new { error = "RecipientEmail is required." });

    await dispatcher.DispatchAsync(req);
    return Results.Ok(new { dispatched = true, eventType = req.EventType });
})
.WithName("SendNotification")
.WithSummary("Dispatch a notification via email and/or WhatsApp");

// ── GET /api/admin/notifications/order/{orderId} ──────────────────────────────
// Admin: view full delivery log for a specific order.
app.MapGet("/api/admin/notifications/order/{orderId:guid}", async (
    Guid orderId,
    NotificationDbContext db) =>
{
    var logs = await db.NotificationLogs
        .Where(n => n.OrderId == orderId)
        .OrderByDescending(n => n.CreatedAt)
        .Select(n => new NotificationLogDto
        {
            Id           = n.Id,
            OrderId      = n.OrderId,
            EventType    = n.EventType,
            Channel      = n.Channel,
            Recipient    = n.Recipient,
            Status       = n.Status,
            Error        = n.ErrorMessage,
            AttemptCount = n.AttemptCount,
            CreatedAt    = n.CreatedAt,
            SentAt       = n.SentAt
        })
        .ToListAsync();

    return Results.Ok(logs);
})
.RequireAuthorization()
.WithName("AdminGetOrderNotifications")
.WithSummary("Admin: delivery log for all notifications sent for an order");

// ── GET /api/admin/notifications/failed ──────────────────────────────────────
// Admin: view notifications that have exhausted all retries.
app.MapGet("/api/admin/notifications/failed", async (NotificationDbContext db) =>
{
    var logs = await db.NotificationLogs
        .Where(n => n.Status == "Failed" && n.AttemptCount >= 3)
        .OrderByDescending(n => n.CreatedAt)
        .Take(100)
        .Select(n => new NotificationLogDto
        {
            Id           = n.Id,
            OrderId      = n.OrderId,
            EventType    = n.EventType,
            Channel      = n.Channel,
            Recipient    = n.Recipient,
            Status       = n.Status,
            Error        = n.ErrorMessage,
            AttemptCount = n.AttemptCount,
            CreatedAt    = n.CreatedAt,
            SentAt       = n.SentAt
        })
        .ToListAsync();

    return Results.Ok(logs);
})
.RequireAuthorization()
.WithName("AdminGetFailedNotifications")
.WithSummary("Admin: notifications that exhausted all retry attempts");

// ── GET /api/notifications/preferences ───────────────────────────────────────
// Customer: get their notification preferences.
app.MapGet("/api/notifications/preferences", async (
    HttpContext ctx,
    NotificationDbContext db) =>
{
    if (!TryGetUserId(ctx, out var userId))
        return Results.Unauthorized();

    var prefs = await db.NotificationPreferences.FindAsync(userId);
    if (prefs == null)
    {
        // Return defaults — no row means opted in to everything
        return Results.Ok(new
        {
            MarketingEmail        = true,
            MarketingWhatsApp     = true,
            TransactionalWhatsApp = true
        });
    }

    return Results.Ok(new
    {
        prefs.MarketingEmail,
        prefs.MarketingWhatsApp,
        prefs.TransactionalWhatsApp
    });
})
.RequireAuthorization()
.WithName("GetNotificationPreferences")
.WithSummary("Customer: get notification preferences");

// ── PUT /api/notifications/preferences ───────────────────────────────────────
// Customer: update notification preferences.
app.MapPut("/api/notifications/preferences", async (
    UpdatePreferencesRequest req,
    HttpContext ctx,
    NotificationDbContext db) =>
{
    if (!TryGetUserId(ctx, out var userId))
        return Results.Unauthorized();

    var prefs = await db.NotificationPreferences.FindAsync(userId);
    if (prefs == null)
    {
        prefs = new NotificationPreference { UserId = userId };
        db.NotificationPreferences.Add(prefs);
    }

    prefs.MarketingEmail        = req.MarketingEmail;
    prefs.MarketingWhatsApp     = req.MarketingWhatsApp;
    prefs.TransactionalWhatsApp = req.TransactionalWhatsApp;
    prefs.UpdatedAt             = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(new { updated = true });
})
.RequireAuthorization()
.WithName("UpdateNotificationPreferences")
.WithSummary("Customer: update notification preferences");

app.Run();

// ── Helpers ───────────────────────────────────────────────────────────────────

static bool TryGetUserId(HttpContext ctx, out Guid userId)
{
    userId = Guid.Empty;
    var claim = ctx.User.FindFirst("sub") ?? ctx.User.FindFirst("userId");
    return claim != null && Guid.TryParse(claim.Value, out userId);
}
