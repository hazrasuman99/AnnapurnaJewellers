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

// MOD-09 DTO aliases
using InitiatePaymentRequestDto  = PaymentService.DTOs.InitiatePaymentRequestDto;
using InitiatePaymentResultDto   = PaymentService.DTOs.InitiatePaymentResultDto;
using CreateCodPaymentDto        = PaymentService.DTOs.CreateCodPaymentDto;
using RetryPaymentDto            = PaymentService.DTOs.RetryPaymentDto;
using PaymentStatusDto           = PaymentService.DTOs.PaymentStatusDto;

var builder = WebApplication.CreateBuilder(args);

// =======================
// CORS
// =======================
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? new[] { "http://localhost:5173", "http://localhost:5174" }) // the website address(es), from settings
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


// ═══════════════════════════════════════════════════════════════════════════
//  MOD-09: POST /api/payments/initiate
//  Called right after checkout place-order. Creates a Razorpay order and
//  a pending Payment record. Returns everything the Razorpay SDK needs.
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/payments/initiate", async (
    InitiatePaymentRequestDto dto,
    ClaimsPrincipal user,
    PaymentDbContext db,
    RazorpayService razorpay,
    IHttpClientFactory httpFactory,
    IConfiguration config
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    if (dto.OrderId == Guid.Empty)
        return Results.BadRequest(new { error = "OrderId is required." });

    // Fetch payable amount from OrderService internal endpoint
    var orderClient = httpFactory.CreateClient("OrderService");
    OrderPayableDto? payable;
    try
    {
        payable = await orderClient.GetFromJsonAsync<OrderPayableDto>(
            $"/api/internal/orders/{dto.OrderId}/payable");
    }
    catch
    {
        return Results.BadRequest(new { error = "Could not fetch order details." });
    }

    if (payable == null)
        return Results.NotFound(new { error = "Order not found." });

    if (payable.TotalAmount <= 0)
        return Results.BadRequest(new { error = "Order amount is invalid." });

    // Parse payment method
    if (!Enum.TryParse<PaymentMethod>(dto.Method, true, out var method) ||
        method == PaymentMethod.CashOnDelivery)
        return Results.BadRequest(new { error = "Invalid payment method. Use /api/payments/cod for COD." });

    // Check for duplicate active payment (idempotency)
    var active = await db.Payments.FirstOrDefaultAsync(p =>
        p.OrderId == dto.OrderId &&
        p.Status == PaymentStatus.Pending);

    if (active != null)
    {
        // Return existing pending payment so frontend can resume
        return Results.Ok(new InitiatePaymentResultDto
        {
            PaymentId        = active.Id,
            RazorpayOrderId  = active.GatewayOrderId ?? "",
            Amount           = active.Amount,
            Currency         = "INR",
            RazorpayKeyId    = config["Razorpay:KeyId"]!,
            PaymentReference = active.PaymentReference,
            ExpiresAt        = active.RetryAllowedUntil ?? DateTime.UtcNow.AddMinutes(15)
        });
    }

    // Create Razorpay order
    Razorpay.Api.Order rzpOrder;
    try
    {
        rzpOrder = razorpay.CreateOrder(payable.TotalAmount);
    }
    catch (Exception ex)
    {
        return Results.StatusCode(502); // Bad Gateway — Razorpay unavailable
    }

    var rzpOrderId = rzpOrder["id"]!.ToString();
    var expiresAt  = DateTime.UtcNow.AddMinutes(
        config.GetValue<int>("Payment:PaymentExpiryMinutes", 15));

    var payment = new Payment
    {
        Id               = Guid.NewGuid(),
        UserId           = userId,
        OrderId          = dto.OrderId,
        PaymentReference = $"PAY-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100,999)}",
        Method           = method,
        Provider         = PaymentProvider.Razorpay,
        Amount           = payable.TotalAmount,
        Status           = PaymentStatus.Pending,
        GatewayOrderId   = rzpOrderId,
        CreatedAt        = DateTime.UtcNow,
        RetryAllowedUntil = expiresAt
    };

    db.Payments.Add(payment);
    await db.SaveChangesAsync();

    return Results.Ok(new InitiatePaymentResultDto
    {
        PaymentId        = payment.Id,
        RazorpayOrderId  = rzpOrderId,
        Amount           = payable.TotalAmount,
        Currency         = "INR",
        RazorpayKeyId    = config["Razorpay:KeyId"]!,
        PaymentReference = payment.PaymentReference,
        ExpiresAt        = expiresAt
    });
})
.RequireAuthorization()
.WithTags("Payments")
.WithSummary("MOD-09: Initiate Razorpay payment — returns SDK params to open checkout modal");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-09: POST /api/payments/cod
//  Creates a COD Payment record; admin confirms via /api/admin/payments/{id}/confirm-cod
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/payments/cod", async (
    CreateCodPaymentDto dto,
    ClaimsPrincipal user,
    PaymentDbContext db,
    IHttpClientFactory httpFactory
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Idempotency: don't create duplicate COD records
    var existing = await db.Payments.FirstOrDefaultAsync(p =>
        p.OrderId == dto.OrderId && p.Method == PaymentMethod.CashOnDelivery);

    if (existing != null)
        return Results.Ok(new { paymentId = existing.Id, status = existing.Status.ToString() });

    var orderClient = httpFactory.CreateClient("OrderService");
    OrderPayableDto? payable;
    try
    {
        payable = await orderClient.GetFromJsonAsync<OrderPayableDto>(
            $"/api/internal/orders/{dto.OrderId}/payable");
    }
    catch
    {
        return Results.BadRequest(new { error = "Could not fetch order details." });
    }

    if (payable == null)
        return Results.NotFound(new { error = "Order not found." });

    var payment = new Payment
    {
        Id               = Guid.NewGuid(),
        UserId           = userId,
        OrderId          = dto.OrderId,
        PaymentReference = $"COD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100,999)}",
        Method           = PaymentMethod.CashOnDelivery,
        Provider         = PaymentProvider.Cash,
        Amount           = payable.TotalAmount,
        Status           = PaymentStatus.Pending,
        CreatedAt        = DateTime.UtcNow
    };

    db.Payments.Add(payment);
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        paymentId  = payment.Id,
        status     = payment.Status.ToString(),
        message    = "COD payment registered. Order will be confirmed by our team within 24 hours."
    });
})
.RequireAuthorization()
.WithTags("Payments")
.WithSummary("MOD-09: Register a Cash-on-Delivery payment record");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-09: GET /api/payments/{paymentId}/status  — poll from frontend
// ═══════════════════════════════════════════════════════════════════════════
app.MapGet("/api/payments/{paymentId:guid}/status", async (
    Guid paymentId,
    ClaimsPrincipal user,
    PaymentDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId  = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var payment = await db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);

    if (payment == null || payment.UserId != userId)
        return Results.NotFound();

    var canRetry = payment.Status == PaymentStatus.Failed &&
                   payment.RetryCount < 3 &&
                   (payment.RetryAllowedUntil == null || payment.RetryAllowedUntil > DateTime.UtcNow);

    return Results.Ok(new PaymentStatusDto
    {
        PaymentId  = payment.Id,
        OrderId    = payment.OrderId,
        Status     = payment.Status.ToString(),
        Method     = payment.Method.ToString(),
        Amount     = payment.Amount,
        CreatedAt  = payment.CreatedAt,
        PaidAt     = payment.PaidAt,
        RetryCount = payment.RetryCount,
        CanRetry   = canRetry
    });
})
.RequireAuthorization()
.WithTags("Payments")
.WithSummary("MOD-09: Poll payment status — use after Razorpay callback to confirm server state");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-09: POST /api/payments/{paymentId}/retry
//  Creates a NEW Razorpay order for a failed payment (up to 3 retries)
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/payments/{paymentId:guid}/retry", async (
    Guid paymentId,
    RetryPaymentDto dto,
    ClaimsPrincipal user,
    PaymentDbContext db,
    RazorpayService razorpay,
    IConfiguration config
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId  = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var payment = await db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);

    if (payment == null || payment.UserId != userId)
        return Results.NotFound();

    if (payment.Status == PaymentStatus.Success)
        return Results.Conflict(new { error = "Payment already succeeded." });

    if (payment.RetryCount >= 3)
        return Results.Conflict(new { error = "Maximum retry attempts reached. Please contact support." });

    if (payment.RetryAllowedUntil.HasValue && payment.RetryAllowedUntil < DateTime.UtcNow)
        return Results.Conflict(new { error = "Payment retry window has expired." });

    // Parse optional method override
    if (dto.Method != null &&
        Enum.TryParse<PaymentMethod>(dto.Method, true, out var newMethod) &&
        newMethod != PaymentMethod.CashOnDelivery)
    {
        payment.Method = newMethod;
    }

    // Create fresh Razorpay order
    Razorpay.Api.Order rzpOrder;
    try
    {
        rzpOrder = razorpay.CreateOrder(payment.Amount);
    }
    catch
    {
        return Results.StatusCode(502);
    }

    var rzpOrderId = rzpOrder["id"]!.ToString();
    var expiresAt  = DateTime.UtcNow.AddMinutes(
        config.GetValue<int>("Payment:PaymentExpiryMinutes", 15));

    payment.GatewayOrderId    = rzpOrderId;
    payment.GatewayPaymentId  = null;   // cleared for new attempt
    payment.Status            = PaymentStatus.Pending;
    payment.RetryCount       += 1;
    payment.RetryAllowedUntil = expiresAt;

    await db.SaveChangesAsync();

    return Results.Ok(new InitiatePaymentResultDto
    {
        PaymentId        = payment.Id,
        RazorpayOrderId  = rzpOrderId,
        Amount           = payment.Amount,
        Currency         = "INR",
        RazorpayKeyId    = config["Razorpay:KeyId"]!,
        PaymentReference = payment.PaymentReference,
        ExpiresAt        = expiresAt
    });
})
.RequireAuthorization()
.WithTags("Payments")
.WithSummary("MOD-09: Retry a failed payment — creates a new Razorpay order (max 3 retries)");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-09: POST /api/payments/fail  — called by frontend on Razorpay dismissal
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/payments/{paymentId:guid}/fail", async (
    Guid paymentId,
    ClaimsPrincipal user,
    PaymentDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId  = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var payment = await db.Payments.FirstOrDefaultAsync(p => p.Id == paymentId);

    if (payment == null || payment.UserId != userId)
        return Results.NotFound();

    if (payment.Status == PaymentStatus.Success)
        return Results.Conflict(new { error = "Cannot fail a successful payment." });

    payment.Status = PaymentStatus.Failed;
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "Payment marked as failed." });
})
.RequireAuthorization()
.WithTags("Payments")
.WithSummary("MOD-09: Mark a payment as failed (called when user closes Razorpay modal)");

app.MapPost("/api/payments/verify", async (
    VerifyPaymentDto dto,
    RazorpayService razorpay,
    PaymentDbContext db,
    ClaimsPrincipal user,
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

    // Try to find existing pending payment record (created by /initiate)
    // and promote it, rather than creating a duplicate
    var pending = await db.Payments.FirstOrDefaultAsync(p =>
        p.OrderId == dto.OrderId &&
        p.GatewayOrderId == dto.RazorpayOrderId &&
        p.Status == PaymentStatus.Pending);

    Payment payment;
    if (pending != null)
    {
        pending.GatewayPaymentId = dto.RazorpayPaymentId;
        pending.Status           = PaymentStatus.Success;
        pending.PaidAt           = DateTime.UtcNow;
        pending.CompletedAt      = DateTime.UtcNow;
        payment = pending;
    }
    else
    {
        // Fallback: create new record (direct verify without /initiate)
        Guid userId = Guid.Empty;
        if (user.Identity?.IsAuthenticated == true)
            Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

        payment = new Payment
        {
            Id               = Guid.NewGuid(),
            UserId           = userId,
            OrderId          = dto.OrderId,
            GatewayPaymentId = dto.RazorpayPaymentId,
            GatewayOrderId   = dto.RazorpayOrderId,
            Amount           = dto.Amount,
            Method           = method,
            Provider         = PaymentProvider.Razorpay,
            Status           = PaymentStatus.Success,
            PaidAt           = DateTime.UtcNow,
            CompletedAt      = DateTime.UtcNow,
            CreatedAt        = DateTime.UtcNow,
            PaymentReference = dto.RazorpayOrderId
        };
        db.Payments.Add(payment);
    }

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
