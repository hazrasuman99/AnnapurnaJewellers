using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PaymentService.Data;
using PaymentService.Data.Enums;
using PaymentService.DTOs;
using PaymentService.Models;
using PaymentService.Services;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// =======================
// CORS
// =======================
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "http://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod(); ; // 🔥 THIS WAS MISSING
    });
});

// =======================
// AUTH
// =======================
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = false,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)
        ),

        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddAuthorization();

// =======================
// DATABASE
// =======================
builder.Services.AddDbContext<PaymentDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
);

// =======================
// HTTP CLIENT (OrderService calls)
// =======================
builder.Services.AddHttpClient("OrderService", client =>
{
    client.BaseAddress = new Uri(
        builder.Configuration["Services:OrderService"]!
    );
});


builder.Services.AddScoped<RazorpayService>();


// =======================
// SWAGGER
// =======================
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// =======================
// MIDDLEWARE
// =======================
app.UseSwagger();
app.UseSwaggerUI();

app.UseRouting();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

// ==========================================================
// ======================= WEBHOOK ===========================
// ==========================================================

/* ----------------------------------------------------------
   POST: Payment Gateway Webhook
---------------------------------------------------------- */
app.MapPost("/api/payments/webhook", async (
    HttpRequest request,
    PaymentDbContext db,
    IConfiguration config,
    IHttpClientFactory httpClientFactory
) =>
{
    request.EnableBuffering();

    using var reader = new StreamReader(request.Body);
    var body = await reader.ReadToEndAsync();

    var signature = request.Headers["X-Razorpay-Signature"].FirstOrDefault();
    if (signature == null)
        return Results.BadRequest("Missing signature");

    var secret = config["Razorpay:WebhookSecret"]!;
    var computed = Convert.ToHexString(
        new HMACSHA256(Encoding.UTF8.GetBytes(secret))
            .ComputeHash(Encoding.UTF8.GetBytes(body))
    ).ToLower();

    if (computed != signature)
        return Results.BadRequest("Invalid webhook signature");

    var json = JsonDocument.Parse(body);
    var eventType = json.RootElement.GetProperty("event").GetString();

    if (eventType == "payment.captured")
    {
        var paymentId = json.RootElement
            .GetProperty("payload")
            .GetProperty("payment")
            .GetProperty("entity")
            .GetProperty("id")
            .GetString();

        var payment = await db.Payments
            .FirstOrDefaultAsync(p => p.GatewayPaymentId == paymentId);

        if (payment == null)
        {
            // Payment not created yet → webhook arrived early
            return Results.Ok(new { ignored = true });
        }

        if (payment != null && payment.Status != PaymentStatus.Success)
        {
            payment.Status = PaymentStatus.Success;
            payment.CompletedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            // 🔔 Notify OrderService
            var orderClient = httpClientFactory.CreateClient("OrderService");
            await orderClient.PostAsJsonAsync(
                $"/api/orders/{payment.OrderId}/payment-status",
                new { status = "Paid" }
            );
        }
    }

    return Results.Ok();
})
.DisableAntiforgery();



// ==========================================================
// ======================= ADMIN APIs ========================
// ==========================================================

/* ----------------------------------------------------------
   GET: All Payments (Admin Dashboard)
---------------------------------------------------------- */
app.MapGet("/api/admin/payments", async (
    PaymentDbContext db
) =>
{
    var payments = await db.Payments
        .OrderByDescending(p => p.CreatedAt)
        .Select(p => new AdminPaymentListDto
        {
            PaymentId = p.Id,
            PaymentReference = p.PaymentReference,
            OrderId = p.OrderId,
            Method = p.Method.ToString(),
            Provider = p.Provider.ToString(),
            Amount = p.Amount,
            Status = p.Status.ToString(),
            CreatedAt = p.CreatedAt,
            PaidAt = p.PaidAt
        })
        .ToListAsync();

    return Results.Ok(payments);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   GET: Payments by OrderId (USED BY AdminOrderDetails FE)
---------------------------------------------------------- */
app.MapGet("/api/payments/by-order/{orderId:guid}", async (
    Guid orderId,
    PaymentDbContext db
) =>
{
    var payments = await db.Payments
        .Where(p => p.OrderId == orderId)
        .OrderByDescending(p => p.CreatedAt)
        .Select(p => new
        {
            paymentId = p.Id,
            paymentReference = p.PaymentReference,
            method = p.Method.ToString(),
            provider = p.Provider.ToString(),
            status = p.Status.ToString(),
            amount = p.Amount,
            createdAt = p.CreatedAt,
            paidAt = p.PaidAt,
            completedAt = p.CompletedAt
        })
        .ToListAsync();

    return Results.Ok(payments);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));


app.MapPost("/api/admin/refunds", async (
    CreateRefundDto dto,
    PaymentDbContext db
) =>
{
    var payment = await db.Payments
        .Where(p => p.OrderId == dto.OrderId && p.Status == PaymentStatus.Success)
        .OrderByDescending(p => p.CreatedAt)
        .FirstOrDefaultAsync();

    if (payment == null)
        return Results.NotFound("Successful payment not found");

    var refund = new Refund
    {
        Id = Guid.NewGuid(),
        PaymentId = payment.Id,
        Amount = dto.Amount,
        Status = RefundStatus.Initiated,
        CreatedAt = DateTime.UtcNow
    };

    db.Refunds.Add(refund);
    await db.SaveChangesAsync();

    // 🚧 MOCK gateway refund (real API later)
    refund.Status = RefundStatus.Completed;
    refund.CompletedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        refundId = refund.Id,
        status = refund.Status.ToString()
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"))
.DisableAntiforgery();


app.MapPost("/api/admin/payments/{paymentId:guid}/confirm-cod", async (
    Guid paymentId,
    ClaimsPrincipal user,
    PaymentDbContext db,
    IHttpClientFactory httpClientFactory
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var payment = await db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);
    if (payment == null)
        return Results.NotFound("Payment not found");

    if (payment.Method != PaymentMethod.CashOnDelivery)
        return Results.BadRequest("Not a COD payment");

    if (payment.Status != PaymentStatus.Pending)
        return Results.BadRequest("Payment already confirmed");

    // ✅ Confirm COD
    payment.Status = PaymentStatus.Success;
    payment.PaidAt = DateTime.UtcNow;

    await db.SaveChangesAsync();

    // 🔔 Notify OrderService
    var orderClient = httpClientFactory.CreateClient("OrderService");

    await orderClient.PostAsJsonAsync(
        $"/api/orders/{payment.OrderId}/payment-status",
        new
        {
            status = "Paid"
        }
    );

    return Results.Ok(new
    {
        message = "COD payment confirmed",
        paymentStatus = payment.Status.ToString()
    });
})
.RequireAuthorization();


app.MapPost("/api/payments/create-order", (
    CreatePaymentDto dto,
    RazorpayService razorpay,
    IConfiguration config
) =>
{
    if (dto.Amount <= 0)
        return Results.BadRequest("Invalid amount");

    var order = razorpay.CreateOrder(dto.Amount);

    return Results.Ok(new
    {
        orderId = order["id"]!.ToString(),
        amount = order["amount"]!.ToString(),
        currency = order["currency"]!.ToString(),
        razorpayKey = config["Razorpay:KeyId"]
    });
});


app.MapPost("/api/payments/verify", async (
    VerifyPaymentDto dto,
    RazorpayService razorpay,
    PaymentDbContext db,
    IHttpClientFactory httpClientFactory
) =>
{
    // 🔒 Signature verification
    var isValid = razorpay.VerifySignature(
        dto.RazorpayOrderId,
        dto.RazorpayPaymentId,
        dto.RazorpaySignature
    );

    if (!isValid)
        return Results.BadRequest("Invalid payment signature");

    // 🔒 Idempotency check
    var existing = await db.Payments.FirstOrDefaultAsync(p =>
        p.OrderId == dto.OrderId &&
        p.GatewayPaymentId == dto.RazorpayPaymentId
    );

    if (existing != null)
    {
        return Results.Ok(new
        {
            message = "Payment already verified",
            paymentId = existing.Id
        });
    }

    // 🔒 Safe enum parse
    if (!Enum.TryParse<PaymentMethod>(dto.PaymentMethod, true, out var method) ||
        method == PaymentMethod.CashOnDelivery)
    {
        return Results.BadRequest("Invalid payment method");
    }

    var payment = new Payment
    {
        Id = Guid.NewGuid(),
        OrderId = dto.OrderId,
        GatewayPaymentId = dto.RazorpayPaymentId,
        Amount = dto.Amount,
        Method = method,
        Provider = PaymentProvider.Razorpay,
        Status = PaymentStatus.Success,
        PaidAt = DateTime.UtcNow,
        CompletedAt = DateTime.UtcNow,
        CreatedAt = DateTime.UtcNow,
        PaymentReference = dto.RazorpayOrderId
    };

    db.Payments.Add(payment);
    await db.SaveChangesAsync();

    // 🔔 Notify OrderService
    var orderClient = httpClientFactory.CreateClient("OrderService");

    var response = await orderClient.PostAsJsonAsync(
    $"/api/orders/{payment.OrderId}/payment-status",
    new { status = "Paid" }
);

    Console.WriteLine("OrderService status: " + response.StatusCode);

    if (!response.IsSuccessStatusCode)
    {
        var body = await response.Content.ReadAsStringAsync();
        Console.WriteLine("OrderService error body: " + body);
    }


    return Results.Ok(new
    {
        message = "Payment verified",
        paymentId = payment.Id
    });
});


app.Run();
