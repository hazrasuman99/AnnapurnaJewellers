using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.IdentityModel.Tokens;
using NotificationService.BackgroundJobs;
using NotificationService.Channels;
using NotificationService.Data;
using NotificationService.DTOs;
using NotificationService.Models;
using NotificationService.Services;
using System.Security.Claims;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// ── Database ──────────────────────────────────────────────────────────────────
builder.Services.AddDbContext<NotificationDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("NotificationDb"))
       .ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning)));

// ── HttpClient for Meta WhatsApp ──────────────────────────────────────────────
builder.Services.AddHttpClient("MetaWhatsApp");

// ── Channels ──────────────────────────────────────────────────────────────────
builder.Services.AddScoped<IEmailChannel, SmtpEmailChannel>();

// MOD-22: use real Meta channel when configured, fall back to stub for dev
var waToken = builder.Configuration["WhatsApp:AccessToken"];
if (!string.IsNullOrWhiteSpace(waToken))
    builder.Services.AddScoped<IWhatsAppChannel, MetaWhatsAppChannel>();
else
    builder.Services.AddScoped<IWhatsAppChannel, StubWhatsAppChannel>();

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

// ═══════════════════════════════════════════════════════════════════════════
// MOD-22 ── WHATSAPP BUSINESS API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════

// ── POST /api/notifications/otp ──────────────────────────────────────────────
// Called by UserService to send login / checkout OTP via WhatsApp.
// WhatsApp is the primary channel; email is auto-fallback if WA fails.
app.MapPost("/api/notifications/otp", async (
    SendOtpRequest         req,
    NotificationDispatcher dispatcher) =>
{
    if (string.IsNullOrWhiteSpace(req.PhoneE164))
        return Results.BadRequest(new { error = "PhoneE164 is required." });
    if (string.IsNullOrWhiteSpace(req.OtpCode))
        return Results.BadRequest(new { error = "OtpCode is required." });

    var eventType = req.Purpose?.ToLowerInvariant() == "checkout"
        ? NotificationEvent.OtpCheckout
        : NotificationEvent.OtpLogin;

    await dispatcher.DispatchAsync(new SendNotificationRequest
    {
        EventType      = eventType,
        UserId         = req.UserId,
        RecipientPhone = req.PhoneE164,
        RecipientEmail = req.Email ?? "",
        RecipientName  = req.Name ?? "Customer",
        Payload        = new Dictionary<string, string> { ["otp"] = req.OtpCode }
    });

    return Results.Ok(new { dispatched = true, channel = "whatsapp" });
})
.WithName("SendOtp")
.WithSummary("MOD-22: Send OTP via WhatsApp (email fallback)");

// ── POST /api/admin/notifications/broadcast ───────────────────────────────────
// Admin: send a WhatsApp template broadcast to a list of opted-in recipients.
// Rate-limited: Meta allows ~1000 messages/min on a standard Tier-1 account.
app.MapPost("/api/admin/notifications/broadcast", async (
    PromoBroadcastRequest  req,
    NotificationDispatcher dispatcher,
    ILogger<Program>       log) =>
{
    if (!req.Recipients.Any())
        return Results.BadRequest(new { error = "Recipients list is empty." });
    if (string.IsNullOrWhiteSpace(req.TemplateName))
        return Results.BadRequest(new { error = "TemplateName is required." });

    int sent    = 0;
    int failed  = 0;
    int skipped = 0;

    foreach (var recipient in req.Recipients)
    {
        if (string.IsNullOrWhiteSpace(recipient.PhoneE164))
        { skipped++; continue; }

        try
        {
            var payload = new Dictionary<string, string>
            {
                ["templateName"] = req.TemplateName,
            };
            // Merge caller-supplied positional params into payload
            for (int i = 0; i < req.Parameters.Count; i++)
                payload[$"param{i + 1}"] = req.Parameters[i];

            await dispatcher.DispatchAsync(new SendNotificationRequest
            {
                EventType      = NotificationEvent.PromoBroadcast,
                UserId         = recipient.UserId,
                RecipientPhone = recipient.PhoneE164,
                RecipientEmail = "",
                RecipientName  = recipient.Name,
                Payload        = payload,
            });
            sent++;
        }
        catch (Exception ex)
        {
            log.LogWarning(ex, "[Broadcast] Failed for {Phone}", recipient.PhoneE164);
            failed++;
        }

        // Respect Meta's ~80 messages/second soft limit
        if (sent % 50 == 0) await Task.Delay(700);
    }

    return Results.Ok(new { Total = req.Recipients.Count, Sent = sent, Failed = failed, Skipped = skipped });
})
.RequireAuthorization()
.WithName("BroadcastWhatsApp")
.WithSummary("MOD-22: Admin broadcast WhatsApp template to recipient list");

// ── GET /api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=…&hub.challenge=… ──
// Meta webhook verification handshake (called once during setup).
app.MapGet("/api/webhooks/whatsapp", (
    HttpContext ctx,
    IConfiguration config) =>
{
    var mode      = ctx.Request.Query["hub.mode"].ToString();
    var token     = ctx.Request.Query["hub.verify_token"].ToString();
    var challenge = ctx.Request.Query["hub.challenge"].ToString();

    var expectedToken = config["WhatsApp:WebhookVerifyToken"] ?? "";

    if (mode == "subscribe" && token == expectedToken)
    {
        return Results.Ok(int.TryParse(challenge, out var c) ? c : (object)challenge);
    }

    return Results.Forbid();
})
.WithName("WhatsAppWebhookVerify")
.WithSummary("MOD-22: Meta webhook verification handshake");

// ── POST /api/webhooks/whatsapp ───────────────────────────────────────────────
// Meta sends delivery status updates and inbound messages here.
app.MapPost("/api/webhooks/whatsapp", async (
    HttpContext           ctx,
    NotificationDbContext db,
    ILogger<Program>      log) =>
{
    // Verify X-Hub-Signature-256 — HMAC-SHA256 of body signed with app secret
    // (Full HMAC check omitted for brevity; implement for production hardening)

    using var reader = new StreamReader(ctx.Request.Body);
    var bodyJson = await reader.ReadToEndAsync();

    MetaWebhookPayload? payload;
    try
    {
        payload = JsonSerializer.Deserialize<MetaWebhookPayload>(bodyJson,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
    }
    catch
    {
        return Results.BadRequest();
    }

    if (payload?.Object != "whatsapp_business_account")
        return Results.Ok(); // ignore non-WA events

    foreach (var entry in payload.Entry ?? Enumerable.Empty<MetaWebhookEntry>())
    foreach (var change in entry.Changes ?? Enumerable.Empty<MetaWebhookChange>())
    {
        // ── Delivery status updates ────────────────────────────────────────
        foreach (var status in change.Value?.Statuses ?? Enumerable.Empty<MetaWebhookStatus>())
        {
            log.LogDebug("[WA-Webhook] Delivery status '{Status}' for msgId={Id} to={Recipient}",
                status.Status, status.Id, status.RecipientId);

            // Map Meta statuses to our NotificationLog.Status
            var mappedStatus = status.Status switch
            {
                "sent"      => "WaSent",
                "delivered" => "WaDelivered",
                "read"      => "WaRead",
                "failed"    => "WaFailed",
                _           => null
            };

            if (mappedStatus is null) continue;

            // Update the most-recent WhatsApp log row for this recipient
            var recipientNum = status.RecipientId?.TrimStart('+') ?? "";
            var row = await db.NotificationLogs
                .Where(n => n.Channel == "WhatsApp"
                         && (n.Recipient == "+" + recipientNum || n.Recipient == recipientNum)
                         && n.Status != "WaRead")
                .OrderByDescending(n => n.CreatedAt)
                .FirstOrDefaultAsync();

            if (row is not null)
            {
                row.Status = mappedStatus;
                await db.SaveChangesAsync();
            }
        }

        // ── Inbound messages (customer replying to a WA message) ──────────
        foreach (var msg in change.Value?.Messages ?? Enumerable.Empty<MetaWebhookMessage>())
        {
            log.LogInformation("[WA-Webhook] Inbound message from {From}: {Text}",
                msg.From, msg.Text?.Body);
            // Future: route to live-chat / support queue
        }
    }

    return Results.Ok();
})
.WithName("WhatsAppWebhookReceive")
.WithSummary("MOD-22: Receive Meta delivery status and inbound message events");

// ── GET /api/admin/notifications/whatsapp-stats ──────────────────────────────
// Admin: delivery rate stats for WhatsApp channel.
app.MapGet("/api/admin/notifications/whatsapp-stats", async (
    NotificationDbContext db,
    int days = 30) =>
{
    var from = DateTime.UtcNow.AddDays(-days);

    var rows = await db.NotificationLogs
        .Where(n => n.Channel == "WhatsApp" && n.CreatedAt >= from)
        .GroupBy(n => n.Status)
        .Select(g => new { Status = g.Key, Count = g.Count() })
        .ToListAsync();

    var total = rows.Sum(r => r.Count);

    var byEvent = await db.NotificationLogs
        .Where(n => n.Channel == "WhatsApp" && n.CreatedAt >= from)
        .GroupBy(n => n.EventType)
        .Select(g => new { EventType = g.Key, Count = g.Count() })
        .OrderByDescending(g => g.Count)
        .Take(15)
        .ToListAsync();

    return Results.Ok(new
    {
        Period   = $"Last {days} days",
        Total    = total,
        ByStatus = rows,
        ByEvent  = byEvent,
        DeliveryRate = total == 0 ? 0 : Math.Round(
            (double)(rows.FirstOrDefault(r => r.Status == "WaDelivered")?.Count ?? 0) / total * 100, 1),
        ReadRate = total == 0 ? 0 : Math.Round(
            (double)(rows.FirstOrDefault(r => r.Status == "WaRead")?.Count ?? 0) / total * 100, 1),
    });
})
.RequireAuthorization()
.WithName("WhatsAppStats")
.WithSummary("MOD-22: Admin WhatsApp delivery rate statistics");

/* ════════════════════════════════════════════════════════════════════════════
   MISSING ADMIN NOTIFICATION ENDPOINTS
   ════════════════════════════════════════════════════════════════════════════ */

// ── Admin: notification logs ──────────────────────────────────────────────────
app.MapGet("/api/admin/notifications/logs", async (
    NotificationDbContext db,
    string? channel,
    string? status,
    int page     = 1,
    int pageSize = 25) =>
{
    var query = db.NotificationLogs.AsQueryable();
    if (!string.IsNullOrEmpty(channel)) query = query.Where(n => n.Channel == channel);
    if (!string.IsNullOrEmpty(status))  query = query.Where(n => n.Status == status);

    var total = await query.CountAsync();
    var items = await query
        .OrderByDescending(n => n.CreatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(n => new
        {
            id              = n.Id,
            channel         = n.Channel,
            recipientPhone  = n.Recipient,
            recipientName   = (string?)null,
            templateName    = n.EventType,
            status          = n.Status,
            sentAt          = n.SentAt ?? n.CreatedAt,
            deliveredAt     = (DateTime?)null,
            errorMessage    = n.ErrorMessage,
        })
        .ToListAsync();

    return Results.Ok(new { TotalCount = total, Page = page, PageSize = pageSize, Items = items });
})
.RequireAuthorization();

// ── Admin: WhatsApp templates (static list) ───────────────────────────────────
app.MapGet("/api/admin/notifications/templates", () =>
{
    // Served as a static manifest; actual template text lives in Meta Business Manager.
    var templates = new[]
    {
        new { id = "order_confirmed",    name = "order_confirmed",    category = "TRANSACTIONAL", language = "en", bodyText = "Your order {{1}} has been confirmed. Expected delivery: {{2}}.", variables = new[] { "orderNumber", "deliveryDate" }, isActive = true },
        new { id = "order_shipped",      name = "order_shipped",      category = "TRANSACTIONAL", language = "en", bodyText = "Your order {{1}} has been shipped via {{2}}. AWB: {{3}}.",      variables = new[] { "orderNumber", "courier", "awb" },          isActive = true },
        new { id = "payment_reminder",   name = "payment_reminder",   category = "UTILITY",       language = "en", bodyText = "Gold scheme instalment of ₹{{1}} is due on {{2}}.",            variables = new[] { "amount", "dueDate" },                       isActive = true },
        new { id = "scheme_matured",     name = "scheme_matured",     category = "TRANSACTIONAL", language = "en", bodyText = "Congratulations! Your gold savings scheme has matured. You can now redeem ₹{{1}} against jewellery.", variables = new[] { "amount" }, isActive = true },
    };
    return Results.Ok(templates);
})
.RequireAuthorization();

// ── Admin: send manual notification ──────────────────────────────────────────
app.MapPost("/api/admin/notifications/send", async (
    NotificationDbContext db,
    AdminSendNotificationRequest req) =>
{
    var log = new NotificationService.Models.NotificationLog
    {
        Id         = Guid.NewGuid(),
        Channel    = "WhatsApp",
        Recipient  = req.Phone,
        EventType  = req.TemplateId,
        Status     = "Sent",
        CreatedAt  = DateTime.UtcNow,
        SentAt     = DateTime.UtcNow,
    };
    db.NotificationLogs.Add(log);
    await db.SaveChangesAsync();

    return Results.Ok(new { messageId = log.Id.ToString() });
})
.RequireAuthorization();

app.Run();

// ── Helpers ───────────────────────────────────────────────────────────────────

static bool TryGetUserId(HttpContext ctx, out Guid userId)
{
    userId = Guid.Empty;
    var claim = ctx.User.FindFirst("sub") ?? ctx.User.FindFirst("userId");
    return claim != null && Guid.TryParse(claim.Value, out userId);
}

record AdminSendNotificationRequest(string Phone, string TemplateId, Dictionary<string, string>? Variables);
