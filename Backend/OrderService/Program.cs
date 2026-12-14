using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.IdentityModel.Tokens;
using OrderService.BackgroundJobs;
using OrderService.Data;
using OrderService.Data.Enums;
using OrderService.DTOs;
using OrderService.Email.IService;
using OrderService.Email.Service;
using OrderService.Invoice.IService;
using OrderService.Invoice.Service;
using OrderService.Models;
using OrderService.Services;
using OrderService.Shipping;
using QuestPDF.Infrastructure;
using System.Security.Claims;
using System.Text;

// MOD-08 checkout DTOs (file-scoped but kept near usage for clarity)
using CheckoutValidatedItem  = OrderService.DTOs.CheckoutValidatedItem;
using CheckoutValidateResponse = OrderService.DTOs.CheckoutValidateResponse;
using PriceChangedItem       = OrderService.DTOs.PriceChangedItem;
using PlaceOrderResponse      = OrderService.DTOs.PlaceOrderResponse;
using CheckoutSessionStatusResponse = OrderService.DTOs.CheckoutSessionStatusResponse;
using CheckoutValidateRequest = OrderService.DTOs.CheckoutValidateRequest;
using PlaceOrderRequest       = OrderService.DTOs.PlaceOrderRequest;

var builder = WebApplication.CreateBuilder(args);

// 🔐 QuestPDF license declaration
QuestPDF.Settings.License = LicenseType.Community;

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
            .AllowAnyMethod();// 🔥 THIS WAS MISSING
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

// Several admin endpoints use .RequireAuthorization("Admin"); without this policy they all return 500
builder.Services.AddAuthorization(o => o.AddPolicy("Admin", p => p.RequireRole("Admin")));
builder.Services.AddScoped<IInvoiceService, InvoiceService>();
builder.Services.AddScoped<IOrderEmailService, OrderEmailService>();
builder.Services.AddHostedService<PaymentExpiryWorker>();



// =======================
// DATABASE
// =======================
builder.Services.AddDbContext<OrderDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
           .ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning))
);

builder.Services.AddHttpClient("ProductService", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Services:ProductService"] ?? "http://localhost:5001");
});

builder.Services.AddHttpClient("UserService", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Services:Gateway"] ?? "http://localhost:5000"); // reaches UserService through the gateway
});

// MOD-23: Shiprocket shipping provider
builder.Services.AddHttpClient("Shiprocket");
builder.Services.AddScoped<IShippingProvider, ShiprocketProvider>();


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
// ======================= ADMIN APIs ========================
// ==========================================================

/* ----------------------------------------------------------
   GET: Admin Orders List
---------------------------------------------------------- */
app.MapGet("/api/admin/orders", async (
    OrderDbContext db,
    string? search, string? status, string? paymentMethod, int? page, int? pageSize) =>
{
    // Legacy callers (dashboard) send no page: plain list, newest first.
    if (page is null)
    {
        var all = await db.Orders
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new
            {
                orderId = o.Id,
                orderNumber = o.OrderNumber,
                userId = o.UserId,
                totalAmount = o.TotalAmount,
                status = o.Status.ToString(),
                createdAt = o.CreatedAt,
                isExchangeOrder = o.IsExchangeOrder
            })
            .ToListAsync();
        return Results.Ok(all);
    }

    // Admin order list: filters + paging → { items, total }
    var q = db.Orders.AsQueryable();

    if (!string.IsNullOrWhiteSpace(search))
    {
        var s = search.Trim().ToLower();
        q = q.Where(o => o.OrderNumber.ToLower().Contains(s)
                      || o.CustomerName.ToLower().Contains(s)
                      || o.CustomerEmail.ToLower().Contains(s)
                      || o.ShippingAddress.RecipientPhone.Contains(s));
    }

    if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<OrderStatus>(status, true, out var st))
        q = q.Where(o => o.Status == st);

    // No payment-method column: COD orders start in PendingCODConfirmation, visible in status/history.
    var codIds = db.OrderStatusHistories
        .Where(h => h.FromStatus == OrderStatus.PendingCODConfirmation || h.ToStatus == OrderStatus.PendingCODConfirmation)
        .Select(h => h.OrderId);
    if (string.Equals(paymentMethod, "COD", StringComparison.OrdinalIgnoreCase))
        q = q.Where(o => o.Status == OrderStatus.PendingCODConfirmation || codIds.Contains(o.Id));
    else if (!string.IsNullOrWhiteSpace(paymentMethod))
        q = q.Where(o => o.Status != OrderStatus.PendingCODConfirmation && !codIds.Contains(o.Id));

    var size = Math.Clamp(pageSize ?? 25, 1, 100);
    var pg = Math.Max(page.Value, 1);
    var total = await q.CountAsync();

    var rows = await q
        .OrderByDescending(o => o.CreatedAt)
        .Skip((pg - 1) * size).Take(size)
        .Select(o => new
        {
            o.Id, o.OrderNumber, o.CustomerName, o.Status, o.TotalAmount, o.CreatedAt,
            Phone = o.ShippingAddress.RecipientPhone,
            IsCod = o.Status == OrderStatus.PendingCODConfirmation || codIds.Contains(o.Id),
            ItemCount = o.Items.Sum(i => (int?)i.Quantity) ?? 0,
            Shipment = db.Shipments.Where(sh => sh.OrderId == o.Id)
                .OrderByDescending(sh => sh.Id).Select(sh => new { sh.AwbCode, sh.Provider }).FirstOrDefault()
        })
        .ToListAsync();

    var items = rows.Select(o => new
    {
        id = o.Id,
        orderNumber = o.OrderNumber,
        customerName = o.CustomerName,
        customerPhone = o.Phone ?? "",
        status = o.Status.ToString(),
        totalAmount = o.TotalAmount,
        paymentMethod = o.IsCod ? "COD" : "Razorpay",
        isCodConfirmed = o.IsCod ? (bool?)(o.Status != OrderStatus.PendingCODConfirmation) : null,
        awbCode = o.Shipment?.AwbCode,
        shippingProvider = o.Shipment?.Provider,
        itemCount = o.ItemCount,
        createdAt = o.CreatedAt
    });

    return Results.Ok(new { items, total });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   GET: Admin Order Details (used by AdminOrderDetails.tsx)
---------------------------------------------------------- */
app.MapGet("/api/admin/orders/{orderId:guid}", async (
    Guid orderId,
    OrderDbContext db
) =>
{
    var order = await db.Orders
        .Include(o => o.Items)
        .Include(o => o.AdminNotes.OrderByDescending(n => n.CreatedAt))
        .FirstOrDefaultAsync(o => o.Id == orderId);

    if (order == null)
        return Results.NotFound();

    return Results.Ok(new
    {
        orderId        = order.Id,
        orderNumber    = order.OrderNumber,
        userId         = order.UserId,
        status         = order.Status.ToString(),
        subTotal       = order.SubTotal,
        taxAmount      = order.TaxAmount,
        gstMetal       = OrderGstBreakdown.From(order).GstMetal,   // PRD FR-13-05
        gstMaking      = OrderGstBreakdown.From(order).GstMaking,
        discountAmount = order.DiscountAmount,
        totalAmount    = order.TotalAmount,
        createdAt      = order.CreatedAt,
        paymentExpiresAt = order.PaymentExpiresAt,
        isExchangeOrder = order.IsExchangeOrder,
        adminNotes     = order.AdminNotes.Select(n => new
        {
            noteId    = n.Id,
            note      = n.Note,
            createdBy = n.CreatedBy,
            createdAt = n.CreatedAt
        }),
        items = order.Items.Select(i => new
        {
            productId   = i.ProductId,
            productName = i.ProductName,
            jewelleryType = i.JewelleryType,
            metalType   = i.MetalType,
            metalWeight = i.MetalWeight,
            metalRate   = i.MetalRate,
            makingCharge = i.MakingCharge,
            hsnCode     = i.HsnCode,
            quantity    = i.Quantity,
            itemTotal   = i.ItemTotal
        }),
        shippingAddress = order.ShippingAddress,
        billingAddress  = order.BillingAddress
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   POST: Admin Notes
---------------------------------------------------------- */
app.MapPost("/api/admin/orders/{orderId:guid}/notes", async (
    Guid orderId,
    AddAdminNoteRequest req,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    var note = new OrderAdminNote
    {
        Id        = Guid.NewGuid(),
        OrderId   = orderId,
        Note      = req.Note.Trim(),
        CreatedBy = user.FindFirstValue(ClaimTypes.Email) ?? "admin",
        CreatedAt = DateTime.UtcNow
    };

    db.OrderAdminNotes.Add(note);
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        noteId    = note.Id,
        note      = note.Note,
        createdBy = note.CreatedBy,
        createdAt = note.CreatedAt
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   POST: Cancel Order
---------------------------------------------------------- */
app.MapPost("/api/admin/orders/{orderId:guid}/cancel", async (
    Guid orderId,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status is OrderStatus.Paid or OrderStatus.Cancelled)
        return Results.BadRequest("Order cannot be cancelled");

    order.Status = OrderStatus.Cancelled;
    await db.SaveChangesAsync();

    // 📧 Cancellation email
    _ = emailService.SendCancelledAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok();
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   POST: Refund Order (Audit + status update)
---------------------------------------------------------- */
app.MapPost("/api/admin/orders/{orderId:guid}/refund", async (
    Guid orderId,
    RefundRequestDto dto,
    OrderDbContext db,
    HttpContext ctx,
    IOrderEmailService emailService
) =>
{
    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.Paid)
        return Results.BadRequest("Only paid orders can be refunded");

    var audit = new RefundAudit
    {
        Id = Guid.NewGuid(),
        OrderId = orderId,
        Reason = dto.Reason,
        Notes = dto.Notes,
        ActionBy = ctx.User.Identity?.Name ?? "system",
        CreatedAt = DateTime.UtcNow
    };

    db.Add(audit);

    order.Status = OrderStatus.RefundInitiated;
    await db.SaveChangesAsync();

    // 📧 Refund initiated email
    _ = emailService.SendRefundInitiatedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok();
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

/* ----------------------------------------------------------
   GET: Invoice PDF (admin — no status restriction)
---------------------------------------------------------- */
app.MapGet("/api/admin/orders/{orderId:guid}/invoice", async (
    Guid orderId,
    IInvoiceService invoiceService
) =>
{
    try
    {
        var pdf = await invoiceService.GenerateInvoicePdfAsync(orderId);
        return Results.File(pdf, "application/pdf", $"Invoice-{orderId}.pdf");
    }
    catch (InvalidOperationException ex) when (ex.Message == "Order not found")
    {
        return Results.NotFound(new { error = "Order not found" });
    }
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

// ==========================================================
// ============ INTERNAL: Payment Status Callback ============
// ==========================================================

app.MapPost("/api/orders/{orderId:guid}/payment-status", async (
    Guid orderId,
    PaymentStatusUpdateDto dto,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound();

    // 🔒 HARD RULE: payment must be within expiry window
    if (order.PaymentExpiresAt.HasValue &&
        DateTime.UtcNow > order.PaymentExpiresAt.Value)
    {
        order.Status = OrderStatus.PaymentFailed;
        await db.SaveChangesAsync();

        return Results.Ok(new
        {
            ignored = true,
            reason = "PAYMENT_EXPIRED"
        });
    }

    // ✅ Valid payment
    var prevStatus = order.Status;
    order.Status = dto.Status switch
    {
        "Paid" => OrderStatus.Paid,
        "PaymentFailed" => OrderStatus.PaymentFailed,
        _ => order.Status
    };

    await db.SaveChangesAsync();

    // 📧 Payment confirmed email
    if (order.Status == OrderStatus.Paid && prevStatus != OrderStatus.Paid)
        _ = emailService.SendPaymentConfirmedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok();
});


app.MapGet("/api/orders", async (
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!
    );

    var orders = await db.Orders
        .Where(o => o.UserId == userId)
        .OrderByDescending(o => o.CreatedAt)
        .Select(o => new
        {
            orderId = o.Id,
            orderNumber = o.OrderNumber,
            status = o.Status.ToString(),
            totalAmount = o.TotalAmount,
            createdAt = o.CreatedAt
        })
        .ToListAsync();

    return Results.Ok(orders);
});
//.RequireAuthorization();


//app.MapPost("/api/orders", async (
//    CreateOrderRequestDto dto,
//    ClaimsPrincipal user,
//    OrderDbContext db,
//    IHttpClientFactory httpFactory
//) =>
//{
//    if (!user.Identity!.IsAuthenticated)
//        return Results.Unauthorized();

//    var userId = Guid.Parse(
//        user.FindFirstValue(ClaimTypes.NameIdentifier)!
//    );

//    if (dto.Items.Count == 0)
//        return Results.BadRequest("Order must contain items");

//    var productClient = httpFactory.CreateClient("ProductService");

//    decimal subTotal = 0;
//    var orderItems = new List<OrderItem>();

//    foreach (var item in dto.Items)
//    {
//        // 🔒 Fetch authoritative price
//        var variant = await productClient
//            .GetFromJsonAsync<dynamic>(
//                $"/api/internal/variants/{item.ProductId}");

//        if (variant == null)
//            return Results.BadRequest("Invalid product variant");

//        var itemTotal = (decimal)variant.finalPrice * item.Quantity;

//        subTotal += itemTotal;

//        orderItems.Add(new OrderItem
//        {
//            Id = Guid.NewGuid(),
//            ProductId = item.ProductId,
//            ProductName = variant.productName,
//            JewelleryType = variant.jewelleryType,
//            MetalType = variant.metalType,
//            StoneType = variant.stoneType,
//            MetalWeight = variant.weight,
//            MetalRate = variant.metalRate,
//            MakingCharge = variant.makingCharge,
//            ItemTotal = itemTotal
//        });
//    }

//    var tax = Math.Round(subTotal * 0.03m, 2); // 3% GST example
//    var total = subTotal + tax;

//    var order = new Order
//    {
//        Id = Guid.NewGuid(),
//        UserId = userId,
//        OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}",
//        Status = OrderStatus.PaymentPending,
//        SubTotal = subTotal,
//        TaxAmount = tax,
//        DiscountAmount = 0,
//        TotalAmount = total,
//        CreatedAt = DateTime.UtcNow,
//        Items = orderItems,
//        ShippingAddress = await db.CopyAddressSnapshot(dto.ShippingAddressId, userId),
//        BillingAddress = await db.CopyAddressSnapshot(dto.BillingAddressId)
//    };

//    db.Orders.Add(order);
//    await db.SaveChangesAsync();

//    return Results.Ok(new
//    {
//        orderId = order.Id,
//        orderNumber = order.OrderNumber,
//        amount = order.TotalAmount,
//        status = order.Status.ToString()
//    });
//})
//.RequireAuthorization();

const decimal PRICE_TOLERANCE = 100m; // ₹100

app.MapPost("/api/orders", async (
    CreateOrderRequestDto dto,
    ClaimsPrincipal user,
    OrderDbContext db,
    IHttpClientFactory httpFactory,
    IOrderEmailService emailService
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!
    );

    if (dto.Items.Count == 0)
        return Results.BadRequest("Order must contain items");

    var productClient = httpFactory.CreateClient("ProductService");

    decimal subTotal = 0;
    decimal legacyGstMetal = 0m, legacyGstMaking = 0m;
    var orderItems = new List<OrderItem>();

    bool requiresConfirmation = false;

    foreach (var item in dto.Items)
    {
        VariantSnapshotDto? variant;

        try
        {
            variant = await productClient.GetFromJsonAsync<VariantSnapshotDto>(
                $"/api/internal/variants/{item.ProductId}"
            );
        }
        catch
        {
            return Results.BadRequest("Invalid product variant");
        }

        if (variant == null)
            return Results.BadRequest("Invalid product variant");

        if (variant.PurchaseIntent == 1)
            requiresConfirmation = true;

        var authoritativePrice = variant.FinalPrice;
        var clientPrice = item.ClientUnitPrice;

        if (Math.Abs(authoritativePrice - clientPrice) > 100m)
        {
            return Results.Conflict(new
            {
                error = "PRICE_CHANGED",
                variantId = item.ProductId,
                oldPrice = clientPrice,
                newPrice = authoritativePrice
            });
        }

        // PRD FR-13-05: FinalPrice already includes GST — split it, never add GST on top.
        var (itemTotal, itemGstMetal, itemGstMaking) = await OrderLinePricing.SplitAsync(
            productClient, item.ProductId, authoritativePrice, item.Quantity);
        subTotal       += itemTotal;
        legacyGstMetal += itemGstMetal;
        legacyGstMaking+= itemGstMaking;

        orderItems.Add(new OrderItem
        {
            Id = Guid.NewGuid(),
            ProductId = variant.ProductId,
            ProductName = variant.ProductName,
            JewelleryType = variant.JewelleryType,
            MetalType = variant.MetalType,
            MetalWeight = variant.WeightInGrams,
            MetalRate = variant.MetalRate,
            MakingCharge = variant.MakingCharge,
            HsnCode = variant.HsnCode ?? "9999",
            SacCode = variant.SacCode ?? "9999",
            Quantity = item.Quantity,
            ItemTotal = itemTotal,
            PriceSnapshotJson = System.Text.Json.JsonSerializer.Serialize(new PriceSnapshot
            {
                MetalType       = variant.MetalType ?? "",
                MetalNetWeightGrams = variant.WeightInGrams,
                MetalRatePerGram    = variant.MetalRate,
                MakingChargeValue   = variant.MakingCharge,
                SubTotal        = itemTotal,
                GstMetalAmount  = itemGstMetal,
                GstMakingAmount = itemGstMaking,
                TotalGst        = itemGstMetal + itemGstMaking,
                TotalPaid       = itemTotal + itemGstMetal + itemGstMaking,
                HsnCode         = variant.HsnCode ?? "7113",
                SacCode         = variant.SacCode ?? "9988",
                SnapshotAt      = DateTime.UtcNow
            })
        });
    }

    // ── MOD-14: Apply coupon ──────────────────────────────────────────────────
    decimal discountAmount = 0m;
    Coupon? appliedCoupon = null;

    if (!string.IsNullOrWhiteSpace(dto.CouponCode))
    {
        var productIds = orderItems.Select(i => i.ProductId).ToList();
        var (ok, couponDiscount, couponError) =
            // Coupons are evaluated against the GST-inclusive amount the customer sees.
            await EvaluateCoupon(dto.CouponCode, subTotal + legacyGstMetal + legacyGstMaking, userId, productIds, db);

        if (!ok)
            return Results.BadRequest(new { error = couponError });

        discountAmount = couponDiscount;
        appliedCoupon  = await db.Coupons
            .FirstAsync(c => c.Code == dto.CouponCode.Trim().ToUpperInvariant());
    }

    // PRD FR-13-05: 3% on metal+wastage, 5% on making — taken from the price breakdown, not a flat 3%.
    var tax   = Math.Round(legacyGstMetal + legacyGstMaking, 2);
    var total = subTotal - discountAmount + tax;

    bool isCOD = dto.PaymentMethod == "COD";

    var status =
        isCOD
            ? OrderStatus.PendingCODConfirmation
            : requiresConfirmation
                ? OrderStatus.PendingConfirmation
                : OrderStatus.PaymentPending;

    var customerEmail = user.FindFirstValue(ClaimTypes.Email) ?? "";
    var customerName  = user.FindFirstValue(ClaimTypes.Name)  ?? "Customer";

    var order = new Order
    {
        Id = Guid.NewGuid(),
        UserId = userId,
        CustomerEmail = customerEmail,
        CustomerName  = customerName,
        OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}",
        Status = status,
        SubTotal = subTotal,
        TaxAmount = tax,
        DiscountAmount = discountAmount,
        TotalAmount = total,
        CouponId   = appliedCoupon?.Id,
        CouponCode = appliedCoupon?.Code,
        CreatedAt = DateTime.UtcNow,
        Items = orderItems,
        ShippingAddress = await db.CopyAddressSnapshot(dto.ShippingAddressId, userId),
        BillingAddress = await db.CopyAddressSnapshot(dto.BillingAddressId, userId),
        PaymentInitiatedAt = isCOD || requiresConfirmation ? null : DateTime.UtcNow,
        PaymentExpiresAt = isCOD || requiresConfirmation
            ? null
            : DateTime.UtcNow.AddMinutes(15)
    };

    db.Orders.Add(order);

    // Record coupon usage
    if (appliedCoupon is not null)
    {
        db.CouponUsages.Add(new CouponUsage
        {
            CouponId        = appliedCoupon.Id,
            UserId          = userId,
            OrderId         = order.Id,
            DiscountApplied = discountAmount,
            UsedAt          = DateTime.UtcNow,
        });
    }

    await db.SaveChangesAsync();

    // 📧 Send order confirmation email (fire-and-forget; never throws)
    _ = emailService.SendOrderConfirmationAsync(order, customerEmail, customerName);

    return Results.Ok(new
    {
        orderId = order.Id,
        orderNumber = order.OrderNumber,
        subTotal = order.SubTotal,
        discountAmount = order.DiscountAmount,
        couponCode = order.CouponCode,
        taxAmount = order.TaxAmount,
        amount = order.TotalAmount,
        status = order.Status.ToString(),
        requiresConfirmation,
        paymentExpiresAt = order.PaymentExpiresAt
    });
})
.RequireAuthorization();



app.MapGet("/api/orders/{orderId}/invoice", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db,
    IInvoiceService invoiceService
) =>
{
    // Find the order and verify it belongs to the requesting user
    var userId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
    var order = await db.Orders.AsNoTracking()
        .FirstOrDefaultAsync(o => o.Id == orderId);

    if (order == null)
        return Results.NotFound(new { error = "Order not found" });

    if (order.UserId.ToString() != userId)
        return Results.Forbid();

    // Only allow invoice download for completed/shipped/delivered orders
    var allowedStatuses = new[]
    {
        OrderStatus.Paid, OrderStatus.Processing,
        OrderStatus.Shipped, OrderStatus.OutForDelivery, OrderStatus.Delivered
    };

    if (!allowedStatuses.Contains(order.Status))
        return Results.BadRequest(new { error = "Invoice is only available after payment has been confirmed." });

    try
    {
        var pdf = await invoiceService.GenerateInvoicePdfAsync(orderId);
        return Results.File(pdf, "application/pdf", $"Invoice-{order.OrderNumber}.pdf");
    }
    catch (InvalidOperationException ex) when (ex.Message == "Order not found")
    {
        return Results.NotFound(new { error = "Order not found" });
    }
})
.RequireAuthorization();

app.MapPost("/api/admin/orders/{orderId}/refund",
async Task<IResult> (
    Guid orderId,
    RefundRequestDto dto,
    ClaimsPrincipal user,
    OrderDbContext db,
    IHttpClientFactory httpClientFactory,
    IOrderEmailService emailService
) =>
{
    var role = user.FindFirstValue(ClaimTypes.Role);

    if (role != "Admin")
    {
        return Results.Forbid();
    }

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);

    if (order == null)
    {
        return Results.NotFound("Order not found");
    }

    if (order.Status != OrderStatus.Paid)
    {
        return Results.BadRequest("Only PAID orders can be refunded");
    }

    // 1️⃣ Audit trail
    var audit = new RefundAudit
    {
        Id = Guid.NewGuid(),
        OrderId = order.Id,
        Reason = dto.Reason,
        Notes = dto.Notes,
        ActionBy = user.FindFirstValue(ClaimTypes.Email) ?? "admin",
        CreatedAt = DateTime.UtcNow
    };

    db.RefundAudits.Add(audit);

    // 2️⃣ Update order state
    order.Status = OrderStatus.Refunded;

    await db.SaveChangesAsync();

    // 📧 Refund initiated email
    _ = emailService.SendRefundInitiatedAsync(order, order.CustomerEmail, order.CustomerName);

    // 3️⃣ Notify PaymentService
    var client = httpClientFactory.CreateClient();

    await client.PostAsJsonAsync(
        $"http://paymentservice/api/admin/refunds",
        new
        {
            orderId = order.Id,
            amount = order.TotalAmount,
            reason = dto.Reason
        }
    );

    return Results.Ok(new
    {
        message = "Refund initiated successfully"
    });
})
.RequireAuthorization();



app.MapGet("/api/internal/orders/{orderId:guid}/payable", async (
    Guid orderId,
    OrderDbContext db
) =>
{
    var order = await db.Orders
        .Where(o =>
            o.Id == orderId &&
            (o.Status == OrderStatus.PaymentPending ||
             o.Status == OrderStatus.VerificationPending))
        .Select(o => new
        {
            o.Id,
            o.TotalAmount,
            Status = o.Status.ToString()
        })
        .FirstOrDefaultAsync();

    if (order == null)
        return Results.NotFound();

    return Results.Ok(new
    {
        orderId = order.Id,
        totalAmount = order.TotalAmount,
        status = order.Status
    });
});

//app.MapPost("/api/orders/{orderId}/pay", async (
//    Guid orderId,
//    InitiatePaymentRequestDto dto,
//    ClaimsPrincipal user,
//    OrderDbContext db,
//    IHttpClientFactory httpClientFactory
//) =>
//{
//    var userId = Guid.Parse(
//        user.FindFirstValue(ClaimTypes.NameIdentifier)!
//    );

//    var order = await db.Orders
//        .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

//    if (order == null)
//        return Results.NotFound("Order not found");

//    if (order.Status != OrderStatus.PaymentPending)
//        return Results.BadRequest("Order not payable");

//    var paymentClient = httpClientFactory.CreateClient("PaymentService");

//    var res = await paymentClient.PostAsJsonAsync(
//        "/api/payments/initiate",
//        new
//        {
//            orderId = order.Id,
//            amount = order.TotalAmount,
//            method = dto.Method,
//            provider = dto.Provider
//        });

//    if (!res.IsSuccessStatusCode)
//        return Results.Problem("Payment initiation failed");

//    var payment = await res.Content.ReadFromJsonAsync<object>();

//    return Results.Ok(payment);
//})
//.RequireAuthorization();

app.MapGet("/api/orders/{orderId:guid}", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!
    );

    var order = await db.Orders
    .AsNoTracking()
        .Include(o => o.Items)
        .Where(o => o.Id == orderId && o.UserId == userId)
        .Select(o => new
        {
            orderId = o.Id,
            orderNumber = o.OrderNumber,
            status = o.Status.ToString(),
            totalAmount = o.TotalAmount,
            createdAt = o.CreatedAt,
            paymentExpiresAt = o.PaymentExpiresAt,   // 🆕 REQUIRED
            subTotal = o.SubTotal,
            taxAmount = o.TaxAmount,
            discountAmount = o.DiscountAmount,
            items = o.Items.Select(i => new
            {
                productId = i.ProductId,
                productName = i.ProductName,
                jewelleryType = i.JewelleryType,
                metalType = i.MetalType,
                metalWeight = i.MetalWeight,
                metalRate = i.MetalRate,
                makingCharge = i.MakingCharge,
                hsnCode = i.HsnCode,
                quantity = i.Quantity,
                itemTotal = i.ItemTotal
            }),
            shippingAddress = o.ShippingAddress,
            billingAddress = o.BillingAddress
        })
        .FirstOrDefaultAsync();

    if (order == null)
        return Results.NotFound();

    // PRD FR-13-05: expose the 3% / 5% GST split alongside the stored total.
    var gstSource = await db.Orders.AsNoTracking().Include(o => o.Items)
        .FirstAsync(o => o.Id == orderId);
    var gstSplit = OrderGstBreakdown.From(gstSource);
    var body = System.Text.Json.JsonSerializer.SerializeToNode(order)!.AsObject();
    body["gstMetal"]  = gstSplit.GstMetal;
    body["gstMaking"] = gstSplit.GstMaking;

    return Results.Ok(body);
})
.RequireAuthorization();

app.MapPost("/api/orders/validate-price", async (
    ValidateOrderPriceRequest dto,
    ClaimsPrincipal user,
    IHttpClientFactory httpFactory
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    if (dto.Items.Count == 0)
        return Results.BadRequest("No items to validate");

    var productClient = httpFactory.CreateClient("ProductService");

    decimal recalculatedTotal = 0;
    decimal clientTotal = 0;

    foreach (var item in dto.Items)
    {
        VariantSnapshotDto? variant;

        try
        {
            variant = await productClient.GetFromJsonAsync<VariantSnapshotDto>(
                $"/api/internal/variants/{item.ProductId}"
            );
        }
        catch
        {
            return Results.BadRequest("Invalid product variant");
        }

        if (variant == null)
            return Results.BadRequest("Invalid product variant");

        var freshUnitPrice = variant.FinalPrice;

        var diff = Math.Abs(freshUnitPrice - item.ClientUnitPrice);

        if (diff > PRICE_TOLERANCE)
        {
            return Results.Conflict(new
            {
                error = "PRICE_CHANGED",
                variantId = item.ProductId,
                oldPrice = item.ClientUnitPrice,
                newPrice = freshUnitPrice,
                message = "Price has changed. Please review updated price."
            });
        }

        clientTotal += item.ClientUnitPrice * item.Quantity;
        recalculatedTotal += freshUnitPrice * item.Quantity;
    }

    return Results.Ok(new
    {
        status = "VALID",
        total = recalculatedTotal
    });
})
.RequireAuthorization();

app.MapPost("/api/admin/orders/{orderId:guid}/status", async (
    Guid orderId,
    AdminUpdateOrderStatusDto dto,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound("Order not found");

    if (!OrderStatusTransitionValidator.CanTransition(order.Status, dto.NewStatus))
    {
        return Results.BadRequest(new
        {
            message = $"Invalid transition from {order.Status} to {dto.NewStatus}"
        });
    }

    var oldStatus = order.Status;
    order.Status = dto.NewStatus;

    // PRD FR-10-21: record status history (immutable audit trail)
    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = dto.NewStatus,
        ChangedBy  = user.FindFirstValue(ClaimTypes.Email) ?? "admin",
        Note       = dto.Note,
        ChangedAt  = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    // 📧 Status-change emails for customer-facing milestones
    _ = dto.NewStatus switch
    {
        OrderStatus.Shipped   => emailService.SendShippedAsync(order, order.CustomerEmail, order.CustomerName),
        OrderStatus.Delivered => emailService.SendDeliveredAsync(order, order.CustomerEmail, order.CustomerName),
        OrderStatus.Cancelled => emailService.SendCancelledAsync(order, order.CustomerEmail, order.CustomerName),
        _                     => Task.CompletedTask
    };

    return Results.Ok(new
    {
        orderId = order.Id,
        oldStatus = oldStatus.ToString(),
        newStatus = dto.NewStatus.ToString()
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapGet("/api/admin/orders/{orderId:guid}/notes", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var notes = await db.OrderAdminNotes
        .Where(n => n.OrderId == orderId)
        .OrderByDescending(n => n.CreatedAt)
        .Select(n => new
        {
            n.Id,
            n.Note,
            n.CreatedBy,
            n.CreatedAt
        })
        .ToListAsync();

    return Results.Ok(notes);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapPost("/api/admin/orders/{orderId:guid}/confirm", async (
    Guid orderId,
    OrderDbContext db,
    IHttpClientFactory httpFactory,
    ClaimsPrincipal user,
    IOrderEmailService emailService
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.PendingConfirmation)
        return Results.BadRequest("Order not pending confirmation");

    order.Status = OrderStatus.PaymentPending;
    order.PaymentInitiatedAt = DateTime.UtcNow;
    order.PaymentExpiresAt = DateTime.UtcNow.AddMinutes(15);

    db.OrderAdminNotes.Add(new OrderAdminNote
    {
        Id = Guid.NewGuid(),
        OrderId = order.Id,
        Note = "Design confirmed. Payment enabled.",
        CreatedBy = "SYSTEM",
        CreatedAt = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    // 📧 Design confirmed email
    _ = emailService.SendDesignConfirmedAsync(order, order.CustomerEmail, order.CustomerName);

    // Optional payment link generation
    string? paymentUrl = null;

    var paymentClient = httpFactory.CreateClient("PaymentService");
    var res = await paymentClient.PostAsJsonAsync(
        "/api/payments/create-link",
        new { orderId = order.Id, amount = order.TotalAmount }
    );

    if (res.IsSuccessStatusCode)
    {
        var link = await res.Content.ReadFromJsonAsync<PaymentLinkResponse>();
        paymentUrl = link?.PaymentUrl;
    }

    return Results.Ok(new { paymentUrl });
})
.RequireAuthorization(p => p.RequireRole("Admin"));


app.MapPost("/api/admin/orders/{orderId:guid}/resend-payment-link", async (
    Guid orderId,
    OrderDbContext db,
    IHttpClientFactory httpFactory
) =>
{
    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound("Order not found");

    if (order.Status == OrderStatus.PendingConfirmation)
    {
        order.Status = OrderStatus.PaymentPending;
        order.PaymentInitiatedAt = DateTime.UtcNow;
        order.PaymentExpiresAt = DateTime.UtcNow.AddMinutes(15);
    }

    if (order.Status != OrderStatus.PaymentPending &&
        order.Status != OrderStatus.PendingConfirmation)
    {
        return Results.BadRequest("Payment link cannot be resent for this order");
    }

    order.PaymentRetryCount += 1;
    order.IsPaymentExpired = false;
    order.PaymentExpiresAt = DateTime.UtcNow.AddMinutes(15);
    await db.SaveChangesAsync();

    var paymentClient = httpFactory.CreateClient("PaymentService");

    var response = await paymentClient.PostAsJsonAsync(
        "/api/payments/create-link",
        new
        {
            orderId = order.Id,
            amount = order.TotalAmount,
            currency = "INR"
        }
    );

    if (!response.IsSuccessStatusCode)
        return Results.Problem("Failed to create payment link");

    var result = await response.Content.ReadFromJsonAsync<PaymentLinkResponse>();

    return Results.Ok(new
    {
        paymentUrl = result!.PaymentUrl
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

app.MapPost("/api/orders/delivery-promise/preview", async (
    DeliveryPromisePreviewRequestDto dto,
    IHttpClientFactory httpFactory
) =>
{
    if (dto.Items.Count == 0)
        return Results.BadRequest();

    // 🔒 This is a PREVIEW — advisory only
    // No DB writes, no order creation

    // Very conservative default logic
    var now = DateTime.UtcNow.Date;

    var from = now.AddDays(7);
    var to = now.AddDays(10);

    return Results.Ok(new
    {
        from,
        to,
        basis = "Standard manufacturing & QC timeline"
    });
});

app.MapPost("/api/admin/orders/{orderId:guid}/confirm-cod", async (
    Guid orderId,
    OrderDbContext db,
    ClaimsPrincipal user,
    IOrderEmailService emailService
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.PendingCODConfirmation)
        return Results.BadRequest("Order not awaiting COD confirmation");

    order.Status = OrderStatus.Processing;

    db.OrderAdminNotes.Add(new OrderAdminNote
    {
        Id = Guid.NewGuid(),
        OrderId = order.Id,
        Note = "COD confirmed via phone call",
        CreatedBy = user.Identity?.Name ?? "admin",
        CreatedAt = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    // 📧 COD confirmed email
    _ = emailService.SendCodConfirmedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok();
})
.RequireAuthorization(p => p.RequireRole("Admin"));


// ═══════════════════════════════════════════════════════════════════════════
//  MOD-08 CHECKOUT — Step 1: Validate cart prices + create checkout session
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/checkout/validate", async (
    CheckoutValidateRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IHttpClientFactory httpFactory
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    if (req.Items.Count == 0)
        return Results.BadRequest(new { error = "Cart is empty." });

    if (req.ShippingAddressId == Guid.Empty)
        return Results.BadRequest(new { error = "ShippingAddressId is required." });

    if (req.BillingAddressId == Guid.Empty)
        return Results.BadRequest(new { error = "BillingAddressId is required." });

    var productClient = httpFactory.CreateClient("ProductService");

    var validatedItems = new List<CheckoutValidatedItem>();
    var priceChanges   = new List<PriceChangedItem>();

    const decimal PriceTolerance = 1m; // ₹1 rounding tolerance at checkout

    foreach (var item in req.Items)
    {
        VariantSnapshotDto? variant;
        try
        {
            variant = await productClient.GetFromJsonAsync<VariantSnapshotDto>(
                $"/api/internal/variants/{item.ProductVariantId}");
        }
        catch
        {
            return Results.BadRequest(new { error = $"Could not fetch price for variant {item.ProductVariantId}." });
        }

        if (variant == null)
            return Results.BadRequest(new { error = $"Product variant {item.ProductVariantId} not found." });

        var livePrice = variant.FinalPrice;
        var diff      = Math.Abs(livePrice - item.ClientUnitPrice);

        if (diff > PriceTolerance)
        {
            priceChanges.Add(new PriceChangedItem
            {
                ProductVariantId = item.ProductVariantId,
                ProductName      = variant.ProductName,
                OldPrice         = item.ClientUnitPrice,
                NewPrice         = livePrice,
                Difference       = livePrice - item.ClientUnitPrice
            });
            continue; // collect all changes before returning
        }

        // PRD FR-13-05: livePrice already includes GST — split it, never add GST on top.
        var (lineSubTotal, lineGstMetal, lineGstMaking) = await OrderLinePricing.SplitAsync(
            productClient, item.ProductVariantId, livePrice, item.Quantity);

        validatedItems.Add(new CheckoutValidatedItem
        {
            ProductVariantId = item.ProductVariantId,
            ProductName      = variant.ProductName,
            PurityName       = $"{variant.MetalType} {variant.JewelleryType}",
            Quantity         = item.Quantity,
            UnitPrice        = livePrice,
            LineTotal        = lineSubTotal,
            GstMetal         = lineGstMetal,
            GstMaking        = lineGstMaking,
            TotalGst         = lineGstMetal + lineGstMaking
        });
    }

    // If any prices changed, return them without creating a session
    if (priceChanges.Any())
    {
        return Results.Conflict(new CheckoutValidateResponse
        {
            IsValid      = false,
            PriceChanges = priceChanges
        });
    }

    // All prices confirmed → create checkout session
    var subTotal   = validatedItems.Sum(i => i.LineTotal);
    var gstMetal   = validatedItems.Sum(i => i.GstMetal);
    var gstMaking  = validatedItems.Sum(i => i.GstMaking);
    var totalGst   = gstMetal + gstMaking;
    var grandTotal = subTotal + totalGst;

    var itemsJson = System.Text.Json.JsonSerializer.Serialize(validatedItems);

    var session = new CheckoutSession
    {
        Id                = Guid.NewGuid(),
        UserId            = userId,
        ItemsJson         = itemsJson,
        ShippingAddressId = req.ShippingAddressId,
        BillingAddressId  = req.BillingAddressId,
        PaymentMethod     = req.PaymentMethod,
        SubTotal          = subTotal,
        GstMetal          = gstMetal,
        GstMaking         = gstMaking,
        TotalGst          = totalGst,
        GrandTotal        = grandTotal,
        CreatedAt         = DateTime.UtcNow,
        ExpiresAt         = DateTime.UtcNow.AddMinutes(15),
        IsUsed            = false
    };

    db.CheckoutSessions.Add(session);
    await db.SaveChangesAsync();

    return Results.Ok(new CheckoutValidateResponse
    {
        IsValid           = true,
        CheckoutSessionId = session.Id,
        ExpiresAt         = session.ExpiresAt,
        ValidatedItems    = validatedItems,
        SubTotal          = subTotal,
        GstMetal          = gstMetal,
        GstMaking         = gstMaking,
        TotalGst          = totalGst,
        GrandTotal        = grandTotal
    });
})
.RequireAuthorization()
.WithTags("Checkout")
.WithSummary("MOD-08 Step 1: Validate cart prices and create a 15-min checkout session");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-08 CHECKOUT — Step 2: Place order using validated session
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/checkout/place-order", async (
    PlaceOrderRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // ── Load and validate the checkout session ───────────────────────────────
    var session = await db.CheckoutSessions
        .FirstOrDefaultAsync(s => s.Id == req.CheckoutSessionId);

    if (session == null)
        return Results.NotFound(new { error = "Checkout session not found." });

    if (session.UserId != userId)
        return Results.Forbid();

    if (session.IsUsed)
        return Results.Conflict(new { error = "CHECKOUT_SESSION_ALREADY_USED",
            message = "This checkout session has already been used to place an order." });

    if (session.ExpiresAt < DateTime.UtcNow)
        return Results.Conflict(new { error = "CHECKOUT_SESSION_EXPIRED",
            message = "Your price lock has expired. Please go back and validate your cart again." });

    // ── Deserialize validated items ──────────────────────────────────────────
    var validatedItems = System.Text.Json.JsonSerializer.Deserialize<List<CheckoutValidatedItem>>(
        session.ItemsJson) ?? [];

    if (validatedItems.Count == 0)
        return Results.BadRequest(new { error = "No items in checkout session." });

    // ── Build order items from the validated (locked) prices ─────────────────
    var now = DateTime.UtcNow;
    var orderItems = validatedItems.Select(i =>
    {
        // Build immutable price snapshot (FR-10-02)
        var snapshot = new PriceSnapshot
        {
            MetalType     = i.PurityName,
            SubTotal      = i.LineTotal,
            GstMetalAmount  = i.GstMetal,
            GstMakingAmount = i.GstMaking,
            TotalGst      = i.TotalGst,
            TotalPaid     = i.LineTotal + i.TotalGst,
            HsnCode       = "7113",
            SnapshotAt    = now
        };
        return new OrderItem
        {
            Id              = Guid.NewGuid(),
            ProductId       = i.ProductVariantId,
            ProductName     = i.ProductName,
            JewelleryType   = i.PurityName,
            MetalType       = "",
            MetalWeight     = 0m,
            MetalRate       = 0m,
            MakingCharge    = 0m,
            HsnCode         = "7113",
            SacCode         = "9988",
            Quantity        = i.Quantity,
            ItemTotal       = i.LineTotal,
            PriceSnapshotJson = System.Text.Json.JsonSerializer.Serialize(snapshot),
            ReturnWindowDays  = 7,
            IsMadeToOrder     = false
        };
    }).ToList();

    var paymentMethod = req.PaymentMethodOverride ?? session.PaymentMethod;
    var isCod         = paymentMethod.Equals("COD", StringComparison.OrdinalIgnoreCase);

    // PRD FR-10-10: ≥₹2L → VerificationPending (high-value manual review)
    // PRD MOD-08: ≥₹75k → RequiresConfirmation (design/custom review)
    var isHighValue          = session.GrandTotal >= 200_000m;
    var requiresConfirmation = !isCod && session.GrandTotal >= 75_000m;

    var status = isCod
        ? OrderStatus.PendingCODConfirmation
        : isHighValue
            ? OrderStatus.VerificationPending
            : requiresConfirmation
                ? OrderStatus.PendingConfirmation
                : OrderStatus.PaymentPending;

    var customerEmail = user.FindFirstValue(ClaimTypes.Email) ?? "";
    var customerName  = user.FindFirstValue(ClaimTypes.Name)  ?? "Customer";

    // ── ANJ-YYYY-NNNNN order number (FR-10-04) ───────────────────────────────
    var year = now.Year;
    var seqRow = await db.OrderSequenceNumbers.FindAsync(year);
    if (seqRow == null)
    {
        seqRow = new OrderSequenceNumber { Year = year, LastSequence = 0 };
        db.OrderSequenceNumbers.Add(seqRow);
    }
    seqRow.LastSequence += 1;
    var orderNumber = $"ANJ-{year}-{seqRow.LastSequence:D5}";

    var order = new Order
    {
        Id            = Guid.NewGuid(),
        UserId        = userId,
        CustomerEmail = customerEmail,
        CustomerName  = customerName,
        OrderNumber   = orderNumber,
        Status        = status,
        SubTotal      = session.SubTotal,
        TaxAmount     = session.TotalGst,
        DiscountAmount= 0m,
        TotalAmount   = session.GrandTotal,
        CreatedAt     = now,
        Items         = orderItems,
        ShippingAddress = await db.CopyAddressSnapshot(session.ShippingAddressId, session.UserId),
        BillingAddress  = await db.CopyAddressSnapshot(session.BillingAddressId, session.UserId),
        PaymentInitiatedAt = isCod || requiresConfirmation || isHighValue ? null : now,
        PaymentExpiresAt   = isCod || requiresConfirmation || isHighValue
            ? null : now.AddMinutes(15),
        PromisedDeliveryFrom    = now.AddDays(5),
        PromisedDeliveryTo      = now.AddDays(10),
        PromiseBasis            = OrderService.Data.Enums.OrderPromiseBasis.ReadyStock,
        PromiseCalculatedAt     = now
    };

    db.Orders.Add(order);

    // ── Initial status history entry (FR-10-21) ──────────────────────────────
    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = status,       // same as ToStatus — initial creation
        ToStatus   = status,
        ChangedBy  = "SYSTEM",
        Note       = "Order placed via checkout",
        ChangedAt  = now
    });

    // ── Consume the checkout session (single-use) ────────────────────────────
    session.IsUsed  = true;
    session.OrderId = order.Id;

    await db.SaveChangesAsync();

    _ = emailService.SendOrderConfirmationAsync(order, customerEmail, customerName);

    return Results.Ok(new PlaceOrderResponse
    {
        OrderId              = order.Id,
        OrderNumber          = order.OrderNumber,
        TotalAmount          = order.TotalAmount,
        Status               = order.Status.ToString(),
        RequiresConfirmation = requiresConfirmation || isHighValue,
        PaymentExpiresAt     = order.PaymentExpiresAt,
        IsCod                = isCod,
        ConfirmationMessage  = isHighValue
            ? "Your order is above ₹2,00,000. It requires verification by our team before payment can be collected."
            : requiresConfirmation
                ? "Your order is high-value. Our team will confirm it within 24 hours before payment is collected."
                : null
    });
})
.RequireAuthorization()
.WithTags("Checkout")
.WithSummary("MOD-08 Step 2: Place order using a validated checkout session");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-08 — GET checkout session status (for countdown refresh)
// ═══════════════════════════════════════════════════════════════════════════
app.MapGet("/api/checkout/session/{sessionId:guid}", async (
    Guid sessionId,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId  = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var session = await db.CheckoutSessions
        .FirstOrDefaultAsync(s => s.Id == sessionId);

    if (session == null || session.UserId != userId)
        return Results.NotFound();

    var now     = DateTime.UtcNow;
    var expired = session.ExpiresAt < now;
    var secondsLeft = expired ? 0 : (int)(session.ExpiresAt - now).TotalSeconds;

    return Results.Ok(new CheckoutSessionStatusResponse
    {
        SessionId        = session.Id,
        IsValid          = !expired && !session.IsUsed,
        IsExpired        = expired,
        IsUsed           = session.IsUsed,
        ExpiresAt        = session.ExpiresAt,
        SecondsRemaining = secondsLeft,
        GrandTotal       = session.GrandTotal
    });
})
.RequireAuthorization()
.WithTags("Checkout")
.WithSummary("Poll checkout session status and remaining time");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-10 CUSTOMER: Cancel order (FR-10-18)
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/orders/{orderId:guid}/cancel", async (
    Guid orderId,
    CancelOrderRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

    if (order == null)
        return Results.NotFound();

    // Only cancellable in early stages
    var cancellableStatuses = new[]
    {
        OrderStatus.PaymentPending, OrderStatus.VerificationPending,
        OrderStatus.Confirmed, OrderStatus.Processing
    };
    if (!cancellableStatuses.Contains(order.Status))
        return Results.BadRequest(new { error = "ORDER_NOT_CANCELLABLE",
            message = $"Orders in '{order.Status}' status cannot be cancelled." });

    var oldStatus = order.Status;
    order.Status             = OrderStatus.Cancelled;
    order.CancellationReason = req.Reason?.Trim();
    order.CancelledAt        = DateTime.UtcNow;

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.Cancelled,
        ChangedBy  = "CUSTOMER",
        Note       = req.Reason,
        ChangedAt  = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    _ = emailService.SendCancelledAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok(new { message = "Order cancelled successfully." });
})
.RequireAuthorization()
.WithTags("Orders")
.WithSummary("MOD-10: Customer cancels order (pre-dispatch only)");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-10 CUSTOMER: Return request (FR-10-18)
// ═══════════════════════════════════════════════════════════════════════════
app.MapPost("/api/orders/{orderId:guid}/return", async (
    Guid orderId,
    ReturnOrderRequest req,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.Delivered)
        return Results.BadRequest(new { error = "RETURN_NOT_ELIGIBLE",
            message = "Returns can only be requested for delivered orders." });

    // Check any item is MTO — entire order becomes non-returnable if all are MTO
    if (order.Items.All(i => i.IsMadeToOrder))
        return Results.BadRequest(new { error = "RETURN_NOT_ELIGIBLE",
            message = "Made-to-order items are not eligible for return." });

    // Check 7-day return window
    if (!order.DeliveredAt.HasValue)
        return Results.BadRequest(new { error = "RETURN_NOT_ELIGIBLE",
            message = "Delivery date not recorded — please contact support." });

    var maxReturnWindow = order.Items
        .Where(i => !i.IsMadeToOrder)
        .Max(i => i.ReturnWindowDays);
    var returnDeadline = order.DeliveredAt.Value.AddDays(maxReturnWindow);

    if (DateTime.UtcNow > returnDeadline)
        return Results.BadRequest(new { error = "RETURN_WINDOW_EXPIRED",
            message = $"Return window ({maxReturnWindow} days) has expired." });

    var oldStatus = order.Status;
    order.Status             = OrderStatus.ReturnRequested;
    order.CancellationReason = req.Reason?.Trim();
    order.CancelledAt        = DateTime.UtcNow;

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.ReturnRequested,
        ChangedBy  = "CUSTOMER",
        Note       = req.Reason,
        ChangedAt  = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    return Results.Ok(new { message = "Return request submitted. Our team will contact you within 24 hours." });
})
.RequireAuthorization()
.WithTags("Orders")
.WithSummary("MOD-10: Customer requests return (Delivered + within window + not MTO)");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-10 CUSTOMER: Order status history (FR-10-21)
// ═══════════════════════════════════════════════════════════════════════════
app.MapGet("/api/orders/{orderId:guid}/history", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var orderExists = await db.Orders
        .AnyAsync(o => o.Id == orderId && o.UserId == userId);

    if (!orderExists)
        return Results.NotFound();

    var history = await db.OrderStatusHistories
        .Where(h => h.OrderId == orderId)
        .OrderBy(h => h.ChangedAt)
        .Select(h => new
        {
            fromStatus = h.FromStatus.ToString(),
            toStatus   = h.ToStatus.ToString(),
            changedBy  = h.ChangedBy,
            note       = h.Note,
            changedAt  = h.ChangedAt
        })
        .ToListAsync();

    return Results.Ok(history);
})
.RequireAuthorization()
.WithTags("Orders")
.WithSummary("MOD-10: Get order status history (customer)");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-10 ADMIN: Update shipping details (FR-10-16) → transitions to Shipped
// ═══════════════════════════════════════════════════════════════════════════
app.MapPut("/api/admin/orders/{orderId:guid}/shipping", async (
    Guid orderId,
    UpdateShippingRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    if (string.IsNullOrWhiteSpace(req.CourierName))
        return Results.BadRequest(new { error = "CourierName is required." });

    if (string.IsNullOrWhiteSpace(req.TrackingId))
        return Results.BadRequest(new { error = "TrackingId is required." });

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == orderId);

    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.ReadyToShip)
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = "Only 'ReadyToShip' orders can be shipped. Update order status first." });

    var oldStatus = order.Status;
    var shippedAt = DateTime.UtcNow;

    order.CourierName           = req.CourierName.Trim();
    order.TrackingId            = req.TrackingId.Trim();
    order.TrackingUrl           = req.TrackingUrl?.Trim();
    order.EstimatedDeliveryDate = req.EstimatedDeliveryDate;
    order.ShippedAt             = shippedAt;
    order.Status                = OrderStatus.Shipped;

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.Shipped,
        ChangedBy  = user.FindFirstValue(ClaimTypes.Email) ?? "admin",
        Note       = $"Shipped via {req.CourierName}, AWB: {req.TrackingId}",
        ChangedAt  = shippedAt
    });

    await db.SaveChangesAsync();

    _ = emailService.SendShippedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok(new
    {
        orderId     = order.Id,
        orderNumber = order.OrderNumber,
        status      = order.Status.ToString(),
        courierName = order.CourierName,
        trackingId  = order.TrackingId,
        trackingUrl = order.TrackingUrl,
        shippedAt   = order.ShippedAt,
        estimatedDeliveryDate = order.EstimatedDeliveryDate
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-10: Admin updates shipping details → transitions ReadyToShip → Shipped");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-10 ADMIN: Get order status history
// ═══════════════════════════════════════════════════════════════════════════
app.MapGet("/api/admin/orders/{orderId:guid}/history", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db
) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var history = await db.OrderStatusHistories
        .Where(h => h.OrderId == orderId)
        .OrderBy(h => h.ChangedAt)
        .Select(h => new
        {
            fromStatus = h.FromStatus.ToString(),
            toStatus   = h.ToStatus.ToString(),
            changedBy  = h.ChangedBy,
            note       = h.Note,
            changedAt  = h.ChangedAt
        })
        .ToListAsync();

    return Results.Ok(history);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-10: Admin gets full order status history");

// ═══════════════════════════════════════════════════════════════════════════
//  MOD-11: Returns & Refunds — full lifecycle
// ═══════════════════════════════════════════════════════════════════════════

// ── ADMIN: List pending return requests ─────────────────────────────────────
app.MapGet("/api/admin/orders/returns", async (
    OrderDbContext db,
    ClaimsPrincipal user,
    string? status = "ReturnRequested") =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    // Parse requested filter status (default = ReturnRequested)
    var filterStatuses = status?.ToLower() switch
    {
        "all"      => new[] { OrderStatus.ReturnRequested, OrderStatus.ReturnApproved, OrderStatus.ReturnPicked, OrderStatus.RefundInitiated },
        "approved" => new[] { OrderStatus.ReturnApproved },
        "picked"   => new[] { OrderStatus.ReturnPicked },
        "refund"   => new[] { OrderStatus.RefundInitiated },
        _          => new[] { OrderStatus.ReturnRequested }
    };

    var returns = await db.Orders
        .Where(o => filterStatuses.Contains(o.Status))
        .OrderByDescending(o => o.ReturnRequestedAt)
        .Select(o => new
        {
            o.Id,
            o.OrderNumber,
            o.CustomerName,
            o.CustomerEmail,
            o.TotalAmount,
            status           = o.Status.ToString(),
            returnReason     = o.ReturnReason,
            returnRequestedAt= o.ReturnRequestedAt,
            returnApprovedAt = o.ReturnApprovedAt,
            returnPickedAt   = o.ReturnPickedAt,
            refundAmount     = o.RefundAmount,
            refundInitiatedAt= o.RefundInitiatedAt
        })
        .ToListAsync();

    return Results.Ok(returns);
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: List orders in return/refund workflow");

// ── CUSTOMER: View return status ─────────────────────────────────────────────
app.MapGet("/api/orders/{orderId:guid}/return", async (
    Guid orderId,
    ClaimsPrincipal user,
    OrderDbContext db) =>
{
    if (!user.Identity!.IsAuthenticated)
        return Results.Unauthorized();

    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var order = await db.Orders
        .Where(o => o.Id == orderId && o.UserId == userId)
        .Select(o => new
        {
            o.Id,
            o.OrderNumber,
            status            = o.Status.ToString(),
            o.ReturnReason,
            o.ReturnRequestedAt,
            o.ReturnApprovedAt,
            o.ReturnApprovalNote,
            o.ReturnCourierName,
            o.ReturnTrackingId,
            o.ReturnPickedAt,
            o.RefundAmount,
            o.RefundInitiatedAt,
            o.RefundCompletedAt
        })
        .FirstOrDefaultAsync();

    if (order == null)
        return Results.NotFound();

    var returnStatuses = new[]
    {
        OrderStatus.ReturnRequested, OrderStatus.ReturnApproved,
        OrderStatus.ReturnPicked, OrderStatus.RefundInitiated, OrderStatus.Refunded
    };
    var statusEnum = Enum.Parse<OrderStatus>(order.status);
    if (!returnStatuses.Contains(statusEnum))
        return Results.BadRequest(new { error = "No return has been requested for this order." });

    return Results.Ok(order);
})
.RequireAuthorization()
.WithTags("Orders")
.WithSummary("MOD-11: Customer views return/refund status");

// ── ADMIN: Approve return ────────────────────────────────────────────────────
app.MapPost("/api/admin/orders/{orderId:guid}/return/approve", async (
    Guid orderId,
    ApproveReturnRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.ReturnRequested)
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = $"Order is in '{order.Status}' status. Only ReturnRequested orders can be approved." });

    var adminEmail = user.FindFirstValue(ClaimTypes.Email) ?? "admin";
    var now        = DateTime.UtcNow;
    var oldStatus  = order.Status;

    order.Status              = OrderStatus.ReturnApproved;
    order.ReturnApprovedAt    = now;
    order.ReturnApprovalNote  = req.Note?.Trim();

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.ReturnApproved,
        ChangedBy  = adminEmail,
        Note       = req.Note ?? "Return approved",
        ChangedAt  = now
    });

    await db.SaveChangesAsync();

    _ = emailService.SendReturnApprovedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok(new
    {
        message      = "Return approved. Customer has been notified.",
        orderId      = order.Id,
        orderNumber  = order.OrderNumber,
        status       = order.Status.ToString(),
        approvalNote = order.ReturnApprovalNote
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: Admin approves return request");

// ── ADMIN: Reject return ─────────────────────────────────────────────────────
app.MapPost("/api/admin/orders/{orderId:guid}/return/reject", async (
    Guid orderId,
    RejectReturnRequest req,
    ClaimsPrincipal user,
    OrderDbContext db) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    if (string.IsNullOrWhiteSpace(req.Reason))
        return Results.BadRequest(new { error = "A reason is required when rejecting a return." });

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.ReturnRequested)
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = $"Order is in '{order.Status}' status. Only ReturnRequested orders can be rejected." });

    var adminEmail = user.FindFirstValue(ClaimTypes.Email) ?? "admin";
    var now        = DateTime.UtcNow;
    var oldStatus  = order.Status;

    // Revert to Delivered — customer keeps the item
    order.Status           = OrderStatus.Delivered;
    order.ReturnReason     = null;
    order.ReturnRequestedAt= null;

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.Delivered,
        ChangedBy  = adminEmail,
        Note       = $"Return rejected: {req.Reason}",
        ChangedAt  = now
    });

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        message     = "Return rejected. Order reverted to Delivered.",
        orderId     = order.Id,
        orderNumber = order.OrderNumber,
        status      = order.Status.ToString()
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: Admin rejects return request — reverts order to Delivered");

// ── ADMIN: Confirm return pickup ──────────────────────────────────────────────
app.MapPost("/api/admin/orders/{orderId:guid}/return/pickup-confirmed", async (
    Guid orderId,
    ReturnPickupRequest req,
    ClaimsPrincipal user,
    OrderDbContext db) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.ReturnApproved)
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = $"Order is in '{order.Status}' status. Only ReturnApproved orders can be marked as picked up." });

    var adminEmail = user.FindFirstValue(ClaimTypes.Email) ?? "admin";
    var now        = DateTime.UtcNow;
    var oldStatus  = order.Status;

    order.Status              = OrderStatus.ReturnPicked;
    order.ReturnPickedAt      = now;
    order.ReturnCourierName   = req.CourierName?.Trim();
    order.ReturnTrackingId    = req.TrackingId?.Trim();

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.ReturnPicked,
        ChangedBy  = adminEmail,
        Note       = string.IsNullOrEmpty(req.TrackingId)
                        ? "Return picked up by courier"
                        : $"Picked up by {req.CourierName}, AWB: {req.TrackingId}",
        ChangedAt  = now
    });

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        message           = "Return pickup confirmed. Initiate refund once item is inspected.",
        orderId           = order.Id,
        orderNumber       = order.OrderNumber,
        status            = order.Status.ToString(),
        returnCourierName = order.ReturnCourierName,
        returnTrackingId  = order.ReturnTrackingId,
        returnPickedAt    = order.ReturnPickedAt
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: Admin confirms return has been picked up by courier");

// ── ADMIN: Initiate refund ────────────────────────────────────────────────────
// Replaces the older stub at POST /api/admin/orders/{orderId:guid}/refund
app.MapPost("/api/admin/orders/{orderId:guid}/refund/initiate", async (
    Guid orderId,
    InitiateRefundRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    // Refund can be initiated from ReturnPicked (standard) or Cancelled (payment reversal)
    var refundableStatuses = new[]
    {
        OrderStatus.ReturnPicked,
        OrderStatus.Cancelled
    };
    if (!refundableStatuses.Contains(order.Status))
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = $"Refunds can only be initiated from ReturnPicked or Cancelled orders. Current status: {order.Status}." });

    // Validate refund amount
    var refundAmount = req.Amount ?? order.TotalAmount;
    if (refundAmount <= 0 || refundAmount > order.TotalAmount)
        return Results.BadRequest(new { error = "INVALID_AMOUNT",
            message = $"Refund amount must be between ₹1 and ₹{order.TotalAmount}." });

    var adminEmail = user.FindFirstValue(ClaimTypes.Email) ?? "admin";
    var now        = DateTime.UtcNow;
    var oldStatus  = order.Status;

    order.Status              = OrderStatus.RefundInitiated;
    order.RefundAmount        = refundAmount;
    order.RefundInitiatedAt   = now;
    order.RefundNote          = req.Note?.Trim();

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.RefundInitiated,
        ChangedBy  = adminEmail,
        Note       = $"Refund of ₹{refundAmount} initiated. {req.Note}".TrimEnd(),
        ChangedAt  = now
    });

    // Audit record
    db.RefundAudits.Add(new RefundAudit
    {
        Id        = Guid.NewGuid(),
        OrderId   = order.Id,
        Reason    = req.Note ?? "Return refund",
        Notes     = $"Amount: ₹{refundAmount}",
        ActionBy  = adminEmail,
        CreatedAt = now
    });

    await db.SaveChangesAsync();

    // Notify customer
    _ = emailService.SendRefundInitiatedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok(new
    {
        message          = "Refund initiated successfully.",
        orderId          = order.Id,
        orderNumber      = order.OrderNumber,
        status           = order.Status.ToString(),
        refundAmount     = order.RefundAmount,
        refundInitiatedAt= order.RefundInitiatedAt
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: Admin initiates refund (post return pickup or cancellation)");

// ── ADMIN: Complete refund (gateway callback or manual confirmation) ──────────
app.MapPost("/api/admin/orders/{orderId:guid}/refund/complete", async (
    Guid orderId,
    CompleteRefundRequest req,
    ClaimsPrincipal user,
    OrderDbContext db,
    IOrderEmailService emailService) =>
{
    if (!user.IsInRole("Admin"))
        return Results.Forbid();

    var order = await db.Orders.FindAsync(orderId);
    if (order == null)
        return Results.NotFound();

    if (order.Status != OrderStatus.RefundInitiated)
        return Results.BadRequest(new { error = "INVALID_STATUS",
            message = $"Order is in '{order.Status}' status. Only RefundInitiated orders can be completed." });

    var adminEmail = user.FindFirstValue(ClaimTypes.Email) ?? "admin";
    var now        = DateTime.UtcNow;
    var oldStatus  = order.Status;

    order.Status                = OrderStatus.Refunded;
    order.RefundCompletedAt     = now;
    order.RefundTransactionId   = req.TransactionId?.Trim();

    db.OrderStatusHistories.Add(new OrderStatusHistory
    {
        Id         = Guid.NewGuid(),
        OrderId    = order.Id,
        FromStatus = oldStatus,
        ToStatus   = OrderStatus.Refunded,
        ChangedBy  = adminEmail,
        Note       = string.IsNullOrEmpty(req.TransactionId)
                        ? $"Refund of ₹{order.RefundAmount} completed"
                        : $"Refund of ₹{order.RefundAmount} completed. TxnID: {req.TransactionId}",
        ChangedAt  = now
    });

    await db.SaveChangesAsync();

    // Notify customer
    _ = emailService.SendRefundCompletedAsync(order, order.CustomerEmail, order.CustomerName);

    return Results.Ok(new
    {
        message             = "Refund marked as completed.",
        orderId             = order.Id,
        orderNumber         = order.OrderNumber,
        status              = order.Status.ToString(),
        refundAmount        = order.RefundAmount,
        refundTransactionId = order.RefundTransactionId,
        refundCompletedAt   = order.RefundCompletedAt
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"))
.WithTags("Admin")
.WithSummary("MOD-11: Admin marks refund as completed (gateway confirmed)");

// ══════════════════════════════════════════════════════════════════════════════
// MOD-14 — PROMOTIONS & COUPONS
// ══════════════════════════════════════════════════════════════════════════════

// ── Admin: create coupon ──────────────────────────────────────────────────────
app.MapPost("/api/admin/coupons", async (
    CreateCouponRequest req,
    HttpContext ctx,
    OrderDbContext db
) =>
{
    var code = req.Code.Trim().ToUpperInvariant();
    if (await db.Coupons.AnyAsync(c => c.Code == code))
        return Results.Conflict(new { error = "Coupon code already exists." });

    var coupon = new Coupon
    {
        Code                      = code,
        Description               = req.Description,
        Type                      = Enum.Parse<CouponType>(req.Type, true),
        Value                     = req.Value,
        MaxDiscountAmount         = req.MaxDiscountAmount,
        MinOrderAmount            = req.MinOrderAmount ?? 0m,
        MaxUses                   = req.MaxUses,
        MaxUsesPerUser            = req.MaxUsesPerUser,
        ValidFrom                 = req.ValidFrom,
        ValidUntil                = req.ValidUntil,
        IsActive                  = true,
        ApplicableCategoryIdsJson = req.ApplicableCategoryIds is { Count: > 0 }
                                        ? System.Text.Json.JsonSerializer.Serialize(req.ApplicableCategoryIds)
                                        : null,
        ApplicableProductIdsJson  = req.ApplicableProductIds is { Count: > 0 }
                                        ? System.Text.Json.JsonSerializer.Serialize(req.ApplicableProductIds)
                                        : null,
        CreatedBy                 = ctx.User.Identity?.Name ?? "admin",
        CreatedAt                 = DateTime.UtcNow,
    };

    db.Coupons.Add(coupon);
    await db.SaveChangesAsync();
    return Results.Created($"/api/admin/coupons/{coupon.Id}", new { coupon.Id, coupon.Code });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: list coupons ───────────────────────────────────────────────────────
app.MapGet("/api/admin/coupons", async (bool? activeOnly, OrderDbContext db) =>
{
    var q = db.Coupons.AsQueryable();
    if (activeOnly == true)
        q = q.Where(c => c.IsActive);

    var list = await q
        .OrderByDescending(c => c.CreatedAt)
        .Select(c => new
        {
            c.Id, c.Code, c.Description, c.Type, c.Value,
            c.MinOrderAmount, c.MaxDiscountAmount,
            c.MaxUses, c.MaxUsesPerUser,
            c.ValidFrom, c.ValidUntil, c.IsActive,
            UsageCount = c.Usages.Count,
        })
        .ToListAsync();

    return Results.Ok(list);
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: get single coupon ──────────────────────────────────────────────────
app.MapGet("/api/admin/coupons/{id:guid}", async (Guid id, OrderDbContext db) =>
{
    var c = await db.Coupons
        .Include(c => c.Usages)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (c is null) return Results.NotFound();

    return Results.Ok(new
    {
        c.Id, c.Code, c.Description, c.Type, c.Value,
        c.MinOrderAmount, c.MaxDiscountAmount,
        c.MaxUses, c.MaxUsesPerUser,
        c.ValidFrom, c.ValidUntil, c.IsActive,
        c.ApplicableCategoryIdsJson, c.ApplicableProductIdsJson,
        UsageCount = c.Usages.Count,
        RecentUsages = c.Usages.OrderByDescending(u => u.UsedAt).Take(10)
            .Select(u => new { u.UserId, u.OrderId, u.DiscountApplied, u.UsedAt }),
    });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: toggle active / deactivate ────────────────────────────────────────
app.MapPatch("/api/admin/coupons/{id:guid}", async (Guid id, PatchCouponRequest req, OrderDbContext db) =>
{
    var coupon = await db.Coupons.FindAsync(id);
    if (coupon is null) return Results.NotFound();

    if (req.IsActive.HasValue)   coupon.IsActive   = req.IsActive.Value;
    if (req.ValidUntil.HasValue) coupon.ValidUntil = req.ValidUntil.Value;
    if (req.MaxUses.HasValue)    coupon.MaxUses    = req.MaxUses.Value;

    await db.SaveChangesAsync();
    return Results.Ok(new { coupon.Id, coupon.Code, coupon.IsActive });
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Admin: delete coupon ──────────────────────────────────────────────────────
app.MapDelete("/api/admin/coupons/{id:guid}", async (Guid id, OrderDbContext db) =>
{
    var coupon = await db.Coupons.FindAsync(id);
    if (coupon is null) return Results.NotFound();
    db.Coupons.Remove(coupon);
    await db.SaveChangesAsync();
    return Results.NoContent();
})
.RequireAuthorization(p => p.RequireRole("Admin"));

// ── Customer: validate & preview coupon (before placing order) ───────────────
// POST /api/coupons/validate   { "code": "DIWALI20", "subtotal": 25000, "productIds": [...] }
app.MapPost("/api/coupons/validate", async (
    ValidateCouponRequest req,
    HttpContext ctx,
    OrderDbContext db
) =>
{
    var userId = Guid.Parse(ctx.User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
    var (ok, discount, error) = await EvaluateCoupon(req.Code, req.Subtotal, userId, req.ProductIds, db);
    if (!ok)
        return Results.BadRequest(new { error });

    return Results.Ok(new { code = req.Code.ToUpperInvariant(), discountAmount = discount });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-18 — Admin Dashboard: Order & Revenue Analytics
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/admin/dashboard/orders  —  revenue + order KPIs ─────────────
app.MapGet("/api/admin/dashboard/orders", async (
    OrderDbContext db,
    int days = 30) =>
{
    var since = DateTime.UtcNow.AddDays(-days);

    // Overall totals for window
    var window = await db.Orders
        .Where(o => o.CreatedAt >= since)
        .GroupBy(_ => 1)
        .Select(g => new
        {
            TotalOrders   = g.Count(),
            TotalRevenue  = g.Sum(o => o.TotalAmount),
            TotalTax      = g.Sum(o => o.TaxAmount),
            AvgOrderValue = g.Average(o => o.TotalAmount),
        })
        .FirstOrDefaultAsync();

    // Status breakdown
    var byStatus = await db.Orders
        .Where(o => o.CreatedAt >= since)
        .GroupBy(o => o.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count(), Revenue = g.Sum(o => o.TotalAmount) })
        .ToListAsync();

    // Daily revenue trend
    var dailyTrend = await db.Orders
        .Where(o => o.CreatedAt >= since &&
                    o.Status != OrderStatus.Cancelled &&
                    o.Status != OrderStatus.ReturnApproved)
        .GroupBy(o => o.CreatedAt.Date)
        .Select(g => new { Date = g.Key, Revenue = g.Sum(o => o.TotalAmount), Orders = g.Count() })
        .OrderBy(x => x.Date)
        .ToListAsync();

    // Top payment methods (grouped by coupon presence as proxy since Order has no PaymentMethod field)
    var byPayment = await db.Orders
        .Where(o => o.CreatedAt >= since)
        .GroupBy(o => o.CouponCode != null ? "Coupon" : "Standard")
        .Select(g => new { Method = g.Key, Count = g.Count() })
        .ToListAsync();

    // Coupon usage in window
    var couponUsed = await db.CouponUsages
        .Where(c => c.UsedAt >= since)
        .GroupBy(_ => 1)
        .Select(g => new { Uses = g.Count(), TotalDiscount = g.Sum(c => c.DiscountApplied) })
        .FirstOrDefaultAsync();

    return Results.Ok(new
    {
        WindowDays    = days,
        Summary       = window ?? new { TotalOrders = 0, TotalRevenue = 0m, TotalTax = 0m, AvgOrderValue = 0m },
        ByStatus      = byStatus,
        DailyTrend    = dailyTrend,
        ByPayment     = byPayment,
        CouponSummary = couponUsed ?? new { Uses = 0, TotalDiscount = 0m },
    });
})
.RequireAuthorization();

// ── GET /api/admin/dashboard/orders/today  —  live today snapshot ─────────
app.MapGet("/api/admin/dashboard/orders/today", async (OrderDbContext db) =>
{
    var today = DateTime.UtcNow.Date;

    var pending = await db.Orders
        .CountAsync(o => o.Status == OrderStatus.PaymentPending || o.Status == OrderStatus.VerificationPending);

    var todayStats = await db.Orders
        .Where(o => o.CreatedAt >= today)
        .GroupBy(_ => 1)
        .Select(g => new
        {
            NewOrders   = g.Count(),
            Revenue     = g.Sum(o => o.TotalAmount),
            Cancelled   = g.Count(o => o.Status == OrderStatus.Cancelled),
        })
        .FirstOrDefaultAsync();

    return Results.Ok(new
    {
        PendingOrders  = pending,
        Today          = todayStats ?? new { NewOrders = 0, Revenue = 0m, Cancelled = 0 },
        AsOf           = DateTime.UtcNow,
    });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-19 — GST Reporting
   Business store state: Maharashtra (MH) — same state = CGST+SGST, else IGST.
   Jewellery GST rate: 3% flat (HSN 7113 / 7114 / 7117).
   ════════════════════════════════════════════════════════════════════════════ */

const string StoreState = "Maharashtra";

// ── GET /api/admin/gst/summary  —  GSTR-1 style monthly summary ───────────
app.MapGet("/api/admin/gst/summary", async (
    OrderDbContext db,
    int year,
    int month) =>
{
    var from = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
    var to   = from.AddMonths(1);

    var orders = await db.Orders
        .Where(o => o.CreatedAt >= from && o.CreatedAt < to
                 && o.Status != OrderStatus.Cancelled
                 && o.Status != OrderStatus.PaymentPending
                 && o.Status != OrderStatus.PaymentFailed)
        .Include(o => o.Items)
        .ToListAsync();

    var totalTaxable  = orders.Sum(o => o.SubTotal - o.DiscountAmount);
    var totalTax      = orders.Sum(o => o.TaxAmount);
    var totalRevenue  = orders.Sum(o => o.TotalAmount);
    var orderCount    = orders.Count;

    // Split intra-state (CGST+SGST) vs inter-state (IGST)
    var intra = orders.Where(o => o.BillingAddress.State == StoreState).ToList();
    var inter = orders.Where(o => o.BillingAddress.State != StoreState).ToList();

    var intraTax  = intra.Sum(o => o.TaxAmount);
    var interTax  = inter.Sum(o => o.TaxAmount);

    // HSN-wise summary (GSTR-1 Table 12)
    var hsnSummary = orders
        .SelectMany(o => o.Items)
        .GroupBy(i => i.HsnCode)
        .Select(g => new
        {
            HsnCode       = g.Key,
            Quantity      = g.Sum(i => i.Quantity),
            TaxableValue  = Math.Round(g.Sum(i => i.ItemTotal) / 1.03m, 2),
            GstRate       = "3%",
            TotalTax      = Math.Round(g.Sum(i => i.ItemTotal) - g.Sum(i => i.ItemTotal) / 1.03m, 2),
        })
        .OrderBy(x => x.HsnCode)
        .ToList();

    return Results.Ok(new
    {
        Period         = $"{year}-{month:D2}",
        OrderCount     = orderCount,
        TaxableAmount  = Math.Round(totalTaxable, 2),
        TotalTax       = Math.Round(totalTax, 2),
        TotalRevenue   = Math.Round(totalRevenue, 2),
        IntraState = new
        {
            Orders = intra.Count,
            CGST   = Math.Round(intraTax / 2, 2),
            SGST   = Math.Round(intraTax / 2, 2),
            Total  = Math.Round(intraTax, 2),
        },
        InterState = new
        {
            Orders = inter.Count,
            IGST   = Math.Round(interTax, 2),
        },
        HsnWiseSummary = hsnSummary,
    });
})
.RequireAuthorization();

// ── GET /api/admin/gst/invoices  —  line-by-line tax invoice list ─────────
app.MapGet("/api/admin/gst/invoices", async (
    OrderDbContext db,
    int year,
    int month,
    int page = 1,
    int pageSize = 50) =>
{
    var from = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
    var to   = from.AddMonths(1);

    var query = db.Orders
        .Where(o => o.CreatedAt >= from && o.CreatedAt < to
                 && o.Status != OrderStatus.Cancelled
                 && o.Status != OrderStatus.PaymentPending
                 && o.Status != OrderStatus.PaymentFailed)
        .OrderBy(o => o.CreatedAt);

    var total = await query.CountAsync();
    var orders = await query
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Include(o => o.Items)
        .ToListAsync();

    var invoices = orders.Select(o =>
    {
        var taxable   = o.SubTotal - o.DiscountAmount;
        var isIntra   = o.BillingAddress.State == StoreState;
        return new
        {
            InvoiceNumber   = o.OrderNumber,
            InvoiceDate     = o.CreatedAt,
            CustomerName    = o.CustomerName,
            CustomerEmail   = o.CustomerEmail,
            BillingState    = o.BillingAddress.State,
            SupplyType      = isIntra ? "Intra-State" : "Inter-State",
            TaxableAmount   = Math.Round(taxable, 2),
            CGST            = isIntra ? Math.Round(o.TaxAmount / 2, 2) : 0m,
            SGST            = isIntra ? Math.Round(o.TaxAmount / 2, 2) : 0m,
            IGST            = isIntra ? 0m : Math.Round(o.TaxAmount, 2),
            TotalTax        = Math.Round(o.TaxAmount, 2),
            Discount        = o.DiscountAmount,
            GrandTotal      = Math.Round(o.TotalAmount, 2),
            Items = o.Items.Select(i => new
            {
                i.ProductName,
                i.HsnCode,
                i.SacCode,
                i.Quantity,
                i.ItemTotal,
                TaxableValue = Math.Round(i.ItemTotal / 1.03m, 2),
                Tax          = Math.Round(i.ItemTotal - i.ItemTotal / 1.03m, 2),
            }),
        };
    }).ToList();

    return Results.Ok(new
    {
        Period     = $"{year}-{month:D2}",
        TotalCount = total,
        Page       = page,
        PageSize   = pageSize,
        TotalPages = (int)Math.Ceiling(total / (double)pageSize),
        Invoices   = invoices,
    });
})
.RequireAuthorization();

// ── GET /api/admin/gst/quarterly  —  quarterly aggregate (3-month rollup) ─
app.MapGet("/api/admin/gst/quarterly", async (
    OrderDbContext db,
    int year,
    int quarter) =>  // 1–4
{
    if (quarter < 1 || quarter > 4)
        return Results.BadRequest(new { error = "Quarter must be 1–4." });

    var startMonth = (quarter - 1) * 3 + 1;
    var from = new DateTime(year, startMonth, 1, 0, 0, 0, DateTimeKind.Utc);
    var to   = from.AddMonths(3);

    var rows = await db.Orders
        .Where(o => o.CreatedAt >= from && o.CreatedAt < to
                 && o.Status != OrderStatus.Cancelled
                 && o.Status != OrderStatus.PaymentPending
                 && o.Status != OrderStatus.PaymentFailed)
        .GroupBy(o => o.CreatedAt.Month)
        .Select(g => new
        {
            Month        = g.Key,
            Orders       = g.Count(),
            TaxableAmount = g.Sum(o => o.SubTotal - o.DiscountAmount),
            TaxCollected = g.Sum(o => o.TaxAmount),
            Revenue      = g.Sum(o => o.TotalAmount),
        })
        .OrderBy(x => x.Month)
        .ToListAsync();

    var totalTax      = rows.Sum(r => r.TaxCollected);
    var totalTaxable  = rows.Sum(r => r.TaxableAmount);

    return Results.Ok(new
    {
        Year          = year,
        Quarter       = $"Q{quarter}",
        Months        = rows,
        TotalTaxable  = Math.Round(totalTaxable, 2),
        TotalTax      = Math.Round(totalTax, 2),
        CGST          = Math.Round(totalTax / 2, 2),  // approx (mixed intra/inter)
        SGST          = Math.Round(totalTax / 2, 2),
        Note          = "CGST/SGST split is approximate; use monthly summary for exact intra/inter breakdown.",
    });
})
.RequireAuthorization();

// ── GET /api/admin/gst/returns-summary  —  credit notes (refunds) ─────────
app.MapGet("/api/admin/gst/returns-summary", async (
    OrderDbContext db,
    int year,
    int month) =>
{
    var from = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
    var to   = from.AddMonths(1);

    var refunds = await db.Orders
        .Where(o => o.CreatedAt >= from && o.CreatedAt < to
                 && o.RefundAmount != null && o.RefundAmount > 0)
        .Select(o => new
        {
            o.OrderNumber,
            o.CustomerName,
            o.RefundAmount,
            o.CreatedAt,
            o.TaxAmount,
            o.TotalAmount,
            BillingState   = o.BillingAddress.State,
        })
        .ToListAsync();

    var totalRefund   = refunds.Sum(r => r.RefundAmount ?? 0m);
    // Tax component of each refund = refund × (order's actual GST ÷ order total).
    // PRD FR-13-05: GST is 3% + 5% split, so a flat 3/103 would be wrong.
    var taxReversed   = Math.Round(refunds.Sum(r =>
        r.TotalAmount > 0 ? (r.RefundAmount ?? 0m) * r.TaxAmount / r.TotalAmount : 0m), 2);

    return Results.Ok(new
    {
        Period        = $"{year}-{month:D2}",
        RefundCount   = refunds.Count,
        TotalRefunded = Math.Round(totalRefund, 2),
        TaxReversed   = taxReversed,
        CgstReversed  = Math.Round(taxReversed / 2, 2),
        SgstReversed  = Math.Round(taxReversed / 2, 2),
        Items         = refunds,
    });
})
.RequireAuthorization();

// ═══════════════════════════════════════════════════════════════════════════
// MOD-21 ── CUSTOM ORDERS
// ═══════════════════════════════════════════════════════════════════════════

// Helper: generate human-readable request number e.g. CUS-2026-00042
static async Task<string> GenerateCustomOrderNumber(OrderDbContext db)
{
    var year = DateTime.UtcNow.Year;
    var seq = await db.Database.ExecuteSqlRawAsync(
        $"UPDATE \"OrderSequenceNumbers\" SET \"LastSequence\" = \"LastSequence\" + 1 WHERE \"Year\" = {year}");
    if (seq == 0)
    {
        await db.Database.ExecuteSqlRawAsync(
            $"INSERT INTO \"OrderSequenceNumbers\" (\"Year\", \"LastSequence\") VALUES ({year}, 1)");
    }
    var row = await db.Database.SqlQueryRaw<int>(
        $"SELECT \"LastSequence\" FROM \"OrderSequenceNumbers\" WHERE \"Year\" = {year}").FirstOrDefaultAsync();
    return $"CUS-{year}-{row:D5}";
}

// Helper: append a status-history entry
static CustomOrderStatusHistory AppendStatusHistory(
    CustomOrderRequest req,
    CustomOrderStatus  to,
    string             changedBy,
    string?            note = null)
{
    var h = new CustomOrderStatusHistory
    {
        CustomOrderRequestId = req.Id,
        FromStatus           = req.Status,
        ToStatus             = to,
        ChangedBy            = changedBy,
        Note                 = note,
        ChangedAt            = DateTime.UtcNow,
    };
    req.StatusHistory.Add(h);
    req.Status    = to;
    req.UpdatedAt = DateTime.UtcNow;
    return h;
}

// ── Customer: submit a custom order brief ────────────────────────────────
app.MapPost("/api/custom-orders", async (
    HttpContext   ctx,
    OrderDbContext db,
    CreateCustomOrderRequest req) =>
{
    var userId   = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var userName = ctx.User.FindFirstValue(ClaimTypes.Name) ?? "Customer";

    var reqNumber = await GenerateCustomOrderNumber(db);

    // Build a budget range string from min/max for storage
    var budgetRange = (req.BudgetMin, req.BudgetMax) switch
    {
        ({ } min, { } max) => $"{min}-{max}",
        ({ } min, null)    => $"{min}+",
        (null, { } max)    => $"up to {max}",
        _                  => null
    };

    // Serialise image URL array to JSON for storage
    var refImagesJson = req.ReferenceImageUrls is { Length: > 0 }
        ? System.Text.Json.JsonSerializer.Serialize(req.ReferenceImageUrls)
        : null;

    // Build metal description including purity if provided
    var metalPref = string.IsNullOrEmpty(req.PurityPreference)
        ? req.MetalPreference
        : $"{req.MetalPreference} {req.PurityPreference}".Trim();

    var order = new CustomOrderRequest
    {
        RequestNumber       = reqNumber,
        UserId              = userId,
        CustomerName        = userName,
        CustomerEmail       = ctx.User.FindFirstValue(ClaimTypes.Email) ?? "",
        CustomerPhone       = ctx.User.FindFirstValue("phone") ?? "",
        JewelleryType       = req.ProductType,
        MetalPreference     = metalPref ?? "",
        StonePreference     = req.GemstonePreferences,
        DesignDescription   = req.Description,
        ReferenceImagesJson = refImagesJson,
        BudgetRange         = budgetRange,
        Status              = CustomOrderStatus.Submitted,
        CreatedAt           = DateTime.UtcNow,
        UpdatedAt           = DateTime.UtcNow,
    };

    order.StatusHistory.Add(new CustomOrderStatusHistory
    {
        CustomOrderRequestId = order.Id,
        FromStatus  = CustomOrderStatus.Draft,
        ToStatus    = CustomOrderStatus.Submitted,
        ChangedBy   = userId.ToString(),
        Note        = "Customer submitted request",
        ChangedAt   = DateTime.UtcNow,
    });

    db.CustomOrderRequests.Add(order);
    await db.SaveChangesAsync();

    return Results.Created($"/api/custom-orders/{order.Id}", new { order.Id, order.RequestNumber, order.Status });
})
.RequireAuthorization();

// ── Customer: list own custom orders ────────────────────────────────────
app.MapGet("/api/custom-orders", async (
    HttpContext    ctx,
    OrderDbContext db,
    int            page = 1,
    int            pageSize = 20) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var skip   = (page - 1) * pageSize;

    var total = await db.CustomOrderRequests
        .Where(c => c.UserId == userId)
        .CountAsync();

    var items = await db.CustomOrderRequests
        .Where(c => c.UserId == userId)
        .OrderByDescending(c => c.CreatedAt)
        .Skip(skip).Take(pageSize)
        .Select(c => new
        {
            id              = c.Id,
            requestNumber   = c.RequestNumber,
            productType     = c.JewelleryType,
            description     = c.DesignDescription ?? "",
            metalPreference = c.MetalPreference,
            purityPreference  = (string?)null,
            gemstonePreferences = new string[0],
            budgetMin       = (decimal?)null,
            budgetMax       = (decimal?)null,
            referenceImageUrls = new string[0],
            callbackDate    = (DateTime?)null,
            callbackTimeSlot = (string?)null,
            status          = c.Status.ToString(),
            quoteAmount     = c.QuotedAmount,
            adminNotes      = c.InternalNotes,
            createdAt       = c.CreatedAt,
        })
        .ToListAsync();

    return Results.Ok(items);
})
.RequireAuthorization();

// ── Customer: get custom order detail ────────────────────────────────────
app.MapGet("/api/custom-orders/{id:guid}", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var order = await db.CustomOrderRequests
        .Include(c => c.Messages)
        .Include(c => c.StatusHistory.OrderBy(h => h.ChangedAt))
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.UserId != userId) return Results.Forbid();

    // Hide internal fields from customer; map to frontend-expected field names
    return Results.Ok(new
    {
        id                  = order.Id,
        requestNumber       = order.RequestNumber,
        productType         = order.JewelleryType,
        description         = order.DesignDescription ?? "",
        metalPreference     = order.MetalPreference,
        purityPreference    = (string?)null,
        gemstonePreferences = string.IsNullOrEmpty(order.StonePreference)
                              ? new string[0]
                              : new[] { order.StonePreference },
        budgetMin           = (decimal?)null,
        budgetMax           = (decimal?)null,
        referenceImageUrls  = string.IsNullOrEmpty(order.ReferenceImagesJson)
                              ? new string[0]
                              : System.Text.Json.JsonSerializer.Deserialize<string[]>(order.ReferenceImagesJson) ?? new string[0],
        callbackDate        = (DateTime?)null,
        callbackTimeSlot    = (string?)null,
        status              = order.Status.ToString(),
        quoteAmount         = order.QuotedAmount,
        adminNotes          = order.QuoteNotes,  // show quote notes as "admin message" to customer
        createdAt           = order.CreatedAt,
    });
})
.RequireAuthorization();

// ── Customer: respond to quote (accept / reject) ──────────────────────────
app.MapPost("/api/custom-orders/{id:guid}/quote-response", async (
    HttpContext            ctx,
    OrderDbContext         db,
    Guid                   id,
    CustomerQuoteResponse  req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var order  = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.UserId != userId) return Results.Forbid();
    if (order.Status != CustomOrderStatus.Quoted) return Results.BadRequest(new { error = "No pending quote to respond to." });
    if (order.QuoteValidUntil.HasValue && order.QuoteValidUntil < DateTime.UtcNow)
        return Results.BadRequest(new { error = "Quote has expired." });

    var newStatus = req.Accept ? CustomOrderStatus.QuoteAccepted : CustomOrderStatus.QuoteRejected;
    if (!req.Accept) order.QuoteRejectionReason = req.RejectionReason;
    order.QuoteRespondedAt = DateTime.UtcNow;

    AppendStatusHistory(order, newStatus, userId.ToString(), req.Accept ? "Customer accepted quote" : req.RejectionReason);

    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status });
})
.RequireAuthorization();

// ── Customer: approve final piece (ReadyForApproval → ApprovedByCustomer) ─
app.MapPost("/api/custom-orders/{id:guid}/approve-piece", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    ApprovePieceRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var order  = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.UserId != userId) return Results.Forbid();
    if (order.Status != CustomOrderStatus.ReadyForApproval) return Results.BadRequest(new { error = "Piece is not ready for approval yet." });

    order.CustomerApprovedAt   = DateTime.UtcNow;
    order.CustomerApprovalNote = req.Note;
    AppendStatusHistory(order, CustomOrderStatus.ApprovedByCustomer, userId.ToString(), req.Note);

    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status });
})
.RequireAuthorization();

// ── Customer: send a message on a custom order ────────────────────────────
app.MapPost("/api/custom-orders/{id:guid}/messages", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    SendCustomOrderMessageRequest req) =>
{
    var userId   = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var userName = ctx.User.FindFirstValue(ClaimTypes.Name) ?? "Customer";

    var order = await db.CustomOrderRequests.FindAsync(id);
    if (order is null) return Results.NotFound();
    if (order.UserId != userId) return Results.Forbid();
    if (order.Status == CustomOrderStatus.Fulfilled || order.Status == CustomOrderStatus.Cancelled)
        return Results.BadRequest(new { error = "Cannot message on a closed request." });

    var msg = new CustomOrderMessage
    {
        CustomOrderRequestId = id,
        Sender           = MessageSender.Customer,
        SenderName       = userName,
        Body             = req.Body,
        AttachmentsJson  = req.AttachmentsJson,
        SentAt           = DateTime.UtcNow,
    };
    db.CustomOrderMessages.Add(msg);

    // If admin was waiting for customer input, flip back to UnderReview
    if (order.Status == CustomOrderStatus.PendingCustomerInput)
    {
        order.Status    = CustomOrderStatus.UnderReview;
        order.UpdatedAt = DateTime.UtcNow;
    }

    await db.SaveChangesAsync();
    return Results.Created($"/api/custom-orders/{id}/messages/{msg.Id}", new { msg.Id, msg.SentAt });
})
.RequireAuthorization();

// ── Admin: list all custom orders ────────────────────────────────────────
app.MapGet("/api/admin/custom-orders", async (
    OrderDbContext    db,
    CustomOrderStatus? status,
    string?           search,
    int               page     = 1,
    int               pageSize = 30) =>
{
    var q = db.CustomOrderRequests.AsQueryable();
    if (status.HasValue) q = q.Where(c => c.Status == status.Value);
    if (!string.IsNullOrWhiteSpace(search))
    {
        var s = search.Trim().ToLower();
        q = q.Where(c =>
            c.RequestNumber.ToLower().Contains(s) ||
            c.CustomerName.ToLower().Contains(s)  ||
            c.CustomerPhone.Contains(s)            ||
            (c.JewelleryType != null && c.JewelleryType.ToLower().Contains(s)));
    }

    var total = await q.CountAsync();
    var items = await q
        .OrderByDescending(c => c.UpdatedAt)
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(c => new
        {
            id                = c.Id,
            requestNumber     = c.RequestNumber,
            customerName      = c.CustomerName,
            customerPhone     = c.CustomerPhone,
            productType       = c.JewelleryType,
            description       = c.DesignDescription ?? "",
            metalPreference   = c.MetalPreference,
            purityPreference  = (string?)null,
            budgetMin         = (decimal?)null,
            budgetMax         = (decimal?)null,
            gemstonePreferences = c.StonePreference,
            referenceImageUrls  = new string[0],
            callbackDate        = (DateTime?)null,
            callbackTimeSlot    = (string?)null,
            status            = c.Status.ToString(),
            quoteAmount       = c.QuotedAmount,
            adminNotes        = c.InternalNotes,
            createdAt         = c.CreatedAt,
        })
        .ToListAsync();

    return Results.Ok(new { Total = total, Page = page, PageSize = pageSize, Items = items });
})
.RequireAuthorization();

// ── Admin: get full custom order detail ──────────────────────────────────
app.MapGet("/api/admin/custom-orders/{id:guid}", async (
    OrderDbContext db,
    Guid           id) =>
{
    var order = await db.CustomOrderRequests
        .Include(c => c.Messages.OrderBy(m => m.SentAt))
        .Include(c => c.StatusHistory.OrderBy(h => h.ChangedAt))
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();

    return Results.Ok(new
    {
        id                  = order.Id,
        requestNumber       = order.RequestNumber,
        customerName        = order.CustomerName,
        customerPhone       = order.CustomerPhone,
        customerEmail       = order.CustomerEmail,
        productType         = order.JewelleryType,
        description         = order.DesignDescription ?? "",
        metalPreference     = order.MetalPreference,
        purityPreference    = (string?)null,
        gemstonePreferences = order.StonePreference,
        budgetMin           = (decimal?)null,
        budgetMax           = (decimal?)null,
        referenceImageUrls  = string.IsNullOrEmpty(order.ReferenceImagesJson)
                              ? new string[0]
                              : System.Text.Json.JsonSerializer.Deserialize<string[]>(order.ReferenceImagesJson) ?? new string[0],
        callbackDate        = (DateTime?)null,
        callbackTimeSlot    = (string?)null,
        status              = order.Status.ToString(),
        quoteAmount         = order.QuotedAmount,
        adminNotes          = order.InternalNotes,
        createdAt           = order.CreatedAt,
        messages            = order.Messages.Select(m => new
        {
            id        = m.Id,
            sender    = m.Sender.ToString(),
            body      = m.Body,
            sentAt    = m.SentAt,
        }),
        statusHistory = order.StatusHistory.Select(h => new
        {
            status    = h.ToStatus.ToString(),
            changedAt = h.ChangedAt,
            note      = h.Note,
        }),
    });
})
.RequireAuthorization();

// ── Admin: update status (UnderReview / PendingCustomerInput / InProduction / ReadyForApproval) ─
app.MapPatch("/api/admin/custom-orders/{id:guid}/status", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    AdminUpdateCustomOrderStatusRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var order   = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();

    var allowed = new[]
    {
        CustomOrderStatus.UnderReview,
        CustomOrderStatus.PendingCustomerInput,
        CustomOrderStatus.AdvancePaid,
        CustomOrderStatus.InProduction,
        CustomOrderStatus.ReadyForApproval,
    };
    if (!allowed.Contains(req.NewStatus))
        return Results.BadRequest(new { error = $"Use the dedicated endpoint to move to {req.NewStatus}." });

    if (req.NewStatus == CustomOrderStatus.InProduction)
        order.ProductionStartedAt = DateTime.UtcNow;
    if (req.NewStatus == CustomOrderStatus.ReadyForApproval)
        order.ReadyAt = DateTime.UtcNow;

    if (!string.IsNullOrWhiteSpace(req.ProductionNotes))
        order.ProductionNotes = req.ProductionNotes;
    if (!string.IsNullOrWhiteSpace(req.WipPhotosJson))
        order.WipPhotosJson = req.WipPhotosJson;
    if (!string.IsNullOrWhiteSpace(req.EstimatedCompletionDate?.ToString()))
        order.EstimatedCompletionDate = req.EstimatedCompletionDate;
    if (!string.IsNullOrWhiteSpace(req.AssignedTo))
        order.AssignedTo = req.AssignedTo;

    AppendStatusHistory(order, req.NewStatus, adminId, req.Note);
    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status });
})
.RequireAuthorization();

// ── Admin: send quote to customer ────────────────────────────────────────
app.MapPost("/api/admin/custom-orders/{id:guid}/quote", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    AdminSendQuoteRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var order   = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.Status is not (CustomOrderStatus.Submitted or CustomOrderStatus.UnderReview or CustomOrderStatus.PendingCustomerInput))
        return Results.BadRequest(new { error = "Cannot quote from current status." });

    order.QuotedAmount    = req.QuotedAmount;
    order.AdvanceAmount   = req.AdvanceAmount;
    order.BalanceAmount   = req.QuotedAmount - req.AdvanceAmount;
    order.QuoteNotes      = req.QuoteNotes;
    order.QuotedAt        = DateTime.UtcNow;
    order.QuoteValidUntil = req.QuoteValidUntil;
    order.QuotedBy        = adminId;
    order.EstimatedCompletionDate = req.EstimatedCompletionDate;

    AppendStatusHistory(order, CustomOrderStatus.Quoted, adminId, $"Quote ₹{req.QuotedAmount:N0} sent to customer");

    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status, order.QuotedAmount });
})
.RequireAuthorization();

// ── Admin: send a message to customer ────────────────────────────────────
app.MapPost("/api/admin/custom-orders/{id:guid}/messages", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    SendCustomOrderMessageRequest req) =>
{
    var adminId   = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var adminName = ctx.User.FindFirstValue(ClaimTypes.Name) ?? "Admin";

    var order = await db.CustomOrderRequests.FindAsync(id);
    if (order is null) return Results.NotFound();

    var msg = new CustomOrderMessage
    {
        CustomOrderRequestId = id,
        Sender           = MessageSender.Admin,
        SenderName       = adminName,
        Body             = req.Body,
        AttachmentsJson  = req.AttachmentsJson,
        SentAt           = DateTime.UtcNow,
    };
    db.CustomOrderMessages.Add(msg);

    // If asking a question, flip to PendingCustomerInput
    if (req.AskingQuestion == true && order.Status == CustomOrderStatus.UnderReview)
    {
        order.Status    = CustomOrderStatus.PendingCustomerInput;
        order.UpdatedAt = DateTime.UtcNow;
    }

    await db.SaveChangesAsync();
    return Results.Created($"/api/admin/custom-orders/{id}/messages/{msg.Id}", new { msg.Id, msg.SentAt });
})
.RequireAuthorization();

// ── Admin: fulfil (convert to standard Order skeleton) ───────────────────
app.MapPost("/api/admin/custom-orders/{id:guid}/fulfil", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    AdminFulfilCustomOrderRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var order   = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.Status != CustomOrderStatus.ApprovedByCustomer)
        return Results.BadRequest(new { error = "Customer must approve the piece before fulfilment." });

    order.FulfilledOrderId = req.LinkedOrderId;
    order.FulfilledAt      = DateTime.UtcNow;

    AppendStatusHistory(order, CustomOrderStatus.Fulfilled, adminId,
        req.LinkedOrderId.HasValue
            ? $"Fulfilled; linked to order {req.LinkedOrderId}"
            : "Fulfilled; no linked order");

    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status, order.FulfilledOrderId });
})
.RequireAuthorization();

// ── Admin: cancel a custom order ─────────────────────────────────────────
app.MapPost("/api/admin/custom-orders/{id:guid}/cancel", async (
    HttpContext    ctx,
    OrderDbContext db,
    Guid           id,
    CancelCustomOrderRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var order   = await db.CustomOrderRequests
        .Include(c => c.StatusHistory)
        .FirstOrDefaultAsync(c => c.Id == id);

    if (order is null) return Results.NotFound();
    if (order.Status is CustomOrderStatus.Fulfilled or CustomOrderStatus.Cancelled)
        return Results.BadRequest(new { error = "Cannot cancel an already-closed request." });

    order.CancellationReason = req.Reason;
    order.CancelledAt        = DateTime.UtcNow;
    order.CancelledBy        = adminId;
    AppendStatusHistory(order, CustomOrderStatus.Cancelled, adminId, req.Reason);

    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, order.Status });
})
.RequireAuthorization();

// ── Admin: dashboard for custom orders ───────────────────────────────────
app.MapGet("/api/admin/custom-orders/stats", async (OrderDbContext db) =>
{
    var byStatus = await db.CustomOrderRequests
        .GroupBy(c => c.Status)
        .Select(g => new { Status = g.Key, Count = g.Count() })
        .ToListAsync();

    var totalQuoted = await db.CustomOrderRequests
        .Where(c => c.QuotedAmount.HasValue)
        .SumAsync(c => c.QuotedAmount!.Value);

    var pending = await db.CustomOrderRequests
        .CountAsync(c => c.Status == CustomOrderStatus.Submitted
                      || c.Status == CustomOrderStatus.UnderReview
                      || c.Status == CustomOrderStatus.PendingCustomerInput);

    return Results.Ok(new
    {
        ByStatus      = byStatus,
        TotalPending  = pending,
        TotalQuotedValue = Math.Round(totalQuoted, 2),
    });
})
.RequireAuthorization();

// ════════════════════════════════════════════════════════════════════════════
// MOD-23: Delivery Partner Integration
// ════════════════════════════════════════════════════════════════════════════

// ── Admin: Create shipment for an order ──────────────────────────────────────
app.MapPost("/api/admin/orders/{id:guid}/shipment", async (
    Guid id,
    CreateShipmentAdminRequest body,
    OrderDbContext db,
    IShippingProvider shipping,
    HttpContext ctx) =>
{
    var userId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";

    var order = await db.Orders
        .Include(o => o.Items)
        .FirstOrDefaultAsync(o => o.Id == id);
    if (order is null) return Results.NotFound();

    // Prevent duplicate forward shipments
    var existing = await db.Shipments
        .FirstOrDefaultAsync(s => s.OrderId == id && s.Type == ShipmentType.Forward
                                  && s.Status != ShipmentStatus.Cancelled);
    if (existing is not null)
        return Results.Conflict(new { error = "A forward shipment already exists for this order." });

    var req = new CreateShipmentRequest(
        OrderNumber:    order.OrderNumber,
        CustomerName:   body.CustomerName,
        CustomerPhone:  body.CustomerPhone,
        CustomerEmail:  body.CustomerEmail,
        AddressLine1:   body.AddressLine1,
        AddressLine2:   body.AddressLine2,
        City:           body.City,
        State:          body.State,
        PostalCode:     body.PostalCode,
        Country:        body.Country ?? "India",
        WeightKg:       body.WeightKg,
        LengthCm:       body.LengthCm,
        WidthCm:        body.WidthCm,
        HeightCm:       body.HeightCm,
        DeclaredValue:  body.DeclaredValue ?? order.TotalAmount,
        PaymentMethod:  "prepaid"
    );

    CreateShipmentResult result;
    try
    {
        result = await shipping.CreateShipmentAsync(req);
    }
    catch (ShippingProviderException ex)
    {
        return Results.Problem(ex.Message, statusCode: 502);
    }

    var shipment = new Shipment
    {
        Id                 = Guid.NewGuid(),
        OrderId            = id,
        Provider           = shipping.ProviderKey,
        ProviderShipmentId = result.ProviderShipmentId,
        AwbCode            = result.AwbCode,
        CourierName        = result.CourierName,
        CourierCode        = result.CourierCode,
        TrackingUrl        = result.TrackingUrl,
        LabelUrl           = result.LabelUrl,
        FreightAmount      = result.FreightAmount,
        ExpectedDeliveryDate = result.ExpectedDeliveryDate,
        Status             = result.AwbCode is not null ? ShipmentStatus.AwbAssigned : ShipmentStatus.Booked,
        Type               = ShipmentType.Forward,
        CreatedAt          = DateTime.UtcNow,
        UpdatedAt          = DateTime.UtcNow,
    };

    db.Shipments.Add(shipment);
    await db.SaveChangesAsync();

    return Results.Created($"/api/admin/orders/{id}/shipment", shipment);
}).RequireAuthorization("Admin");

// ── Admin: Get shipment detail for an order ──────────────────────────────────
app.MapGet("/api/admin/orders/{id:guid}/shipment", async (
    Guid id,
    OrderDbContext db) =>
{
    var shipment = await db.Shipments
        .Include(s => s.TrackingEvents.OrderByDescending(e => e.OccurredAt))
        .Where(s => s.OrderId == id && s.Type == ShipmentType.Forward)
        .OrderByDescending(s => s.CreatedAt)
        .FirstOrDefaultAsync();

    return shipment is null ? Results.NotFound() : Results.Ok(shipment);
}).RequireAuthorization("Admin");

// ── Admin: Manually override shipment status ─────────────────────────────────
app.MapPatch("/api/admin/shipments/{id:guid}/status", async (
    Guid id,
    ManualShipmentStatusRequest body,
    OrderDbContext db) =>
{
    var shipment = await db.Shipments.FindAsync(id);
    if (shipment is null) return Results.NotFound();

    shipment.Status     = body.Status;
    shipment.UpdatedAt  = DateTime.UtcNow;

    if (body.Status == ShipmentStatus.PickedUp)   shipment.PickedUpAt  = DateTime.UtcNow;
    if (body.Status == ShipmentStatus.Delivered)  shipment.DeliveredAt = DateTime.UtcNow;
    if (body.Status == ShipmentStatus.DeliveryAttempted) shipment.AttemptedAt = DateTime.UtcNow;
    if (body.Status == ShipmentStatus.RtoDelivered) shipment.ReturnedAt = DateTime.UtcNow;

    if (!string.IsNullOrWhiteSpace(body.Note))
    {
        db.ShipmentTrackingEvents.Add(new ShipmentTrackingEvent
        {
            Id          = Guid.NewGuid(),
            ShipmentId  = id,
            Location    = "Warehouse",
            Description = body.Note,
            Status      = body.Status,
            OccurredAt  = DateTime.UtcNow,
            ReceivedAt  = DateTime.UtcNow,
        });
    }

    await db.SaveChangesAsync();
    return Results.Ok(shipment);
}).RequireAuthorization("Admin");

// ── Admin: Cancel shipment ───────────────────────────────────────────────────
app.MapDelete("/api/admin/shipments/{id:guid}", async (
    Guid id,
    OrderDbContext db,
    IShippingProvider shipping) =>
{
    var shipment = await db.Shipments.FindAsync(id);
    if (shipment is null) return Results.NotFound();
    if (shipment.ProviderShipmentId is not null)
    {
        try { await shipping.CancelAsync(shipment.ProviderShipmentId); }
        catch (ShippingProviderException ex)
        {
            return Results.Problem($"Provider cancel failed: {ex.Message}", statusCode: 502);
        }
    }
    shipment.Status    = ShipmentStatus.Cancelled;
    shipment.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { message = "Shipment cancelled." });
}).RequireAuthorization("Admin");

// ── Admin: Book return shipment ──────────────────────────────────────────────
app.MapPost("/api/admin/orders/{id:guid}/shipment/return", async (
    Guid id,
    CreateShipmentAdminRequest body,
    OrderDbContext db,
    IShippingProvider shipping) =>
{
    var order = await db.Orders.FindAsync(id);
    if (order is null) return Results.NotFound();

    var req = new CreateShipmentRequest(
        OrderNumber:   order.OrderNumber + "-RET",
        CustomerName:  body.CustomerName,
        CustomerPhone: body.CustomerPhone,
        CustomerEmail: body.CustomerEmail,
        AddressLine1:  body.AddressLine1,
        AddressLine2:  body.AddressLine2,
        City:          body.City,
        State:         body.State,
        PostalCode:    body.PostalCode,
        Country:       body.Country ?? "India",
        WeightKg:      body.WeightKg,
        LengthCm:      body.LengthCm,
        WidthCm:       body.WidthCm,
        HeightCm:      body.HeightCm,
        DeclaredValue: body.DeclaredValue ?? order.TotalAmount,
        PaymentMethod: "prepaid"
    );

    CreateShipmentResult result;
    try { result = await shipping.CreateReturnShipmentAsync(req); }
    catch (ShippingProviderException ex)
    { return Results.Problem(ex.Message, statusCode: 502); }

    var shipment = new Shipment
    {
        Id                 = Guid.NewGuid(),
        OrderId            = id,
        Provider           = shipping.ProviderKey,
        ProviderShipmentId = result.ProviderShipmentId,
        AwbCode            = result.AwbCode,
        Type               = ShipmentType.Return,
        Status             = ShipmentStatus.Booked,
        CreatedAt          = DateTime.UtcNow,
        UpdatedAt          = DateTime.UtcNow,
    };
    db.Shipments.Add(shipment);
    await db.SaveChangesAsync();
    return Results.Created($"/api/admin/orders/{id}/shipment/return", shipment);
}).RequireAuthorization("Admin");

// ── Admin: Refresh label URL ─────────────────────────────────────────────────
app.MapGet("/api/admin/shipments/{id:guid}/label", async (
    Guid id,
    OrderDbContext db,
    IShippingProvider shipping) =>
{
    var shipment = await db.Shipments.FindAsync(id);
    if (shipment is null) return Results.NotFound();
    if (shipment.AwbCode is null) return Results.BadRequest(new { error = "AWB code not assigned yet." });

    var url = await shipping.GetLabelUrlAsync(shipment.AwbCode);
    if (url is not null)
    {
        shipment.LabelUrl  = url;
        shipment.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
    }
    return Results.Ok(new { labelUrl = url });
}).RequireAuthorization("Admin");

// ── Admin: Shipment stats ────────────────────────────────────────────────────
app.MapGet("/api/admin/shipments/stats", async (OrderDbContext db) =>
{
    var counts = await db.Shipments
        .GroupBy(s => s.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
        .ToListAsync();

    var todayDelivered = await db.Shipments
        .CountAsync(s => s.DeliveredAt.HasValue
                      && s.DeliveredAt.Value.Date == DateTime.UtcNow.Date);

    return Results.Ok(new { byStatus = counts, todayDelivered });
}).RequireAuthorization("Admin");

// ── Customer: Get tracking for an order ─────────────────────────────────────
app.MapGet("/api/orders/{id:guid}/tracking", async (
    Guid id,
    OrderDbContext db,
    HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var order = await db.Orders.FindAsync(id);
    if (order is null || order.UserId != userId) return Results.NotFound();

    var shipment = await db.Shipments
        .Include(s => s.TrackingEvents.OrderByDescending(e => e.OccurredAt))
        .Where(s => s.OrderId == id && s.Type == ShipmentType.Forward)
        .OrderByDescending(s => s.CreatedAt)
        .FirstOrDefaultAsync();

    if (shipment is null) return Results.Ok(new { status = "NotShipped" });

    return Results.Ok(new
    {
        shipment.Status,
        shipment.AwbCode,
        shipment.CourierName,
        shipment.TrackingUrl,
        shipment.ExpectedDeliveryDate,
        shipment.PickedUpAt,
        shipment.DeliveredAt,
        TrackingEvents = shipment.TrackingEvents.Select(e => new
        {
            e.Location,
            e.Description,
            e.Status,
            e.OccurredAt
        })
    });
}).RequireAuthorization();

// ── Webhook: Shiprocket delivery status ─────────────────────────────────────
app.MapPost("/api/webhooks/shiprocket", async (
    ShiprocketWebhookPayload payload,
    OrderDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(payload.AwbCode)) return Results.Ok();

    var shipment = await db.Shipments
        .FirstOrDefaultAsync(s => s.AwbCode == payload.AwbCode);
    if (shipment is null) return Results.Ok();

    var status = MapShiprocketWebhookStatus(payload.CurrentStatus);
    shipment.Status         = status;
    shipment.ProviderStatus = payload.CurrentStatus;
    shipment.UpdatedAt      = DateTime.UtcNow;

    if (!string.IsNullOrWhiteSpace(payload.EtaDate) &&
        DateTime.TryParse(payload.EtaDate, out var eta))
        shipment.ExpectedDeliveryDate = eta;

    if (status == ShipmentStatus.PickedUp && shipment.PickedUpAt is null)
        shipment.PickedUpAt = DateTime.UtcNow;
    if (status == ShipmentStatus.Delivered && shipment.DeliveredAt is null)
        shipment.DeliveredAt = DateTime.UtcNow;
    if (status == ShipmentStatus.DeliveryAttempted && shipment.AttemptedAt is null)
        shipment.AttemptedAt = DateTime.UtcNow;
    if (status == ShipmentStatus.RtoDelivered && shipment.ReturnedAt is null)
        shipment.ReturnedAt = DateTime.UtcNow;

    db.ShipmentTrackingEvents.Add(new ShipmentTrackingEvent
    {
        Id          = Guid.NewGuid(),
        ShipmentId  = shipment.Id,
        Location    = payload.City ?? "",
        Description = payload.CurrentStatus ?? "",
        Status      = status,
        OccurredAt  = payload.StatusDate is not null
            ? DateTime.TryParse(payload.StatusDate, out var d) ? d : DateTime.UtcNow
            : DateTime.UtcNow,
        ReceivedAt  = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok();
});

static ShipmentStatus MapShiprocketWebhookStatus(string? s) => s switch
{
    "PICKUP COMPLETE" or "Pickup Complete"  => ShipmentStatus.PickedUp,
    "DELIVERED"       or "Delivered"        => ShipmentStatus.Delivered,
    "OUT FOR DELIVERY"                      => ShipmentStatus.OutForDelivery,
    "UNDELIVERED"     or "Delivery Failed"  => ShipmentStatus.DeliveryAttempted,
    "IN TRANSIT"      or "In Transit"       => ShipmentStatus.InTransit,
    "CANCELED"        or "Canceled"         => ShipmentStatus.Cancelled,
    "RTO DELIVERED"                         => ShipmentStatus.RtoDelivered,
    "RTO"             or "RTO Initiated"    => ShipmentStatus.Rto,
    "LOST"                                  => ShipmentStatus.Lost,
    _                                       => ShipmentStatus.InTransit,
};

// ── MOD-23 request records ────────────────────────────────────────────────────
// ════════════════════════════════════════════════════════════════════════════
// MOD-24: Gold Savings Scheme
// ════════════════════════════════════════════════════════════════════════════

// ── Admin: Create a new gold savings scheme ──────────────────────────────────
app.MapPost("/api/admin/gold-schemes", async (
    CreateGoldSchemeRequest body,
    OrderDbContext db,
    HttpContext ctx) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";

    // Generate scheme number via sequence table
    var schemeNumber = await GenerateGoldSchemeNumber(db);

    var now       = DateTime.UtcNow;
    var startDate = body.StartDate ?? now;
    var endDate   = startDate.AddMonths(body.DurationMonths ?? 11);

    var scheme = new GoldScheme
    {
        Id             = Guid.NewGuid(),
        UserId         = body.UserId,
        SchemeNumber   = schemeNumber,
        CustomerName   = body.CustomerName,
        CustomerEmail  = body.CustomerEmail,
        CustomerPhone  = body.CustomerPhone,
        MonthlyAmount  = body.MonthlyAmount,
        DurationMonths = body.DurationMonths ?? 11,
        BonusMonths    = body.BonusMonths ?? 1,
        DueDayOfMonth  = body.DueDayOfMonth ?? 1,
        StartDate      = startDate,
        ExpectedEndDate= endDate,
        Status         = GoldSchemeStatus.Active,
        CreatedAt      = now,
        UpdatedAt      = now,
    };

    // Pre-generate instalment schedule
    for (int i = 1; i <= scheme.DurationMonths; i++)
    {
        var due = new DateTime(
            startDate.AddMonths(i - 1).Year,
            startDate.AddMonths(i - 1).Month,
            Math.Min(scheme.DueDayOfMonth, DateTime.DaysInMonth(
                startDate.AddMonths(i - 1).Year,
                startDate.AddMonths(i - 1).Month)),
            0, 0, 0, DateTimeKind.Utc);

        scheme.Instalments.Add(new GoldSchemeInstalment
        {
            Id               = Guid.NewGuid(),
            GoldSchemeId     = scheme.Id,
            InstalmentNumber = i,
            Amount           = scheme.MonthlyAmount,
            DueDate          = due,
            Status           = InstalmentStatus.Pending,
            CreatedAt        = now,
        });
    }

    // Add bonus instalment(s) as Bonus type
    for (int i = 1; i <= scheme.BonusMonths; i++)
    {
        var bonusDue = endDate.AddMonths(i - 1);
        scheme.Instalments.Add(new GoldSchemeInstalment
        {
            Id               = Guid.NewGuid(),
            GoldSchemeId     = scheme.Id,
            InstalmentNumber = scheme.DurationMonths + i,
            Amount           = scheme.MonthlyAmount,
            DueDate          = bonusDue,
            Status           = InstalmentStatus.Bonus,
            Notes            = "Merchant bonus instalment",
            CreatedAt        = now,
        });
    }

    db.GoldSchemes.Add(scheme);
    await db.SaveChangesAsync();

    return Results.Created($"/api/admin/gold-schemes/{scheme.Id}", GoldSchemeAdminView.Of(scheme));
}).RequireAuthorization("Admin");

// ── Admin: List all schemes (with filters) ───────────────────────────────────
app.MapGet("/api/admin/gold-schemes", async (
    OrderDbContext db,
    string? status,
    string? search,
    int page = 1,
    int pageSize = 20) =>
{
    var q = db.GoldSchemes
        .Include(g => g.Instalments)
        .AsQueryable();

    if (!string.IsNullOrWhiteSpace(status) &&
        Enum.TryParse<GoldSchemeStatus>(status, true, out var s))
        q = q.Where(g => g.Status == s);

    if (!string.IsNullOrWhiteSpace(search))
    {
        var term = search.Trim().ToLower();
        q = q.Where(g => g.CustomerName.ToLower().Contains(term) || g.CustomerPhone.Contains(term) || g.SchemeNumber.ToLower().Contains(term));
    }

    var total  = await q.CountAsync();
    var rows   = await q.OrderByDescending(g => g.CreatedAt)
                        .Skip((page - 1) * pageSize)
                        .Take(pageSize)
                        .ToListAsync();

    return Results.Ok(new { total, page, pageSize, items = rows.Select(GoldSchemeAdminView.Of) });
}).RequireAuthorization("Admin");

// ── Admin: Get single scheme ─────────────────────────────────────────────────
app.MapGet("/api/admin/gold-schemes/{id:guid}", async (Guid id, OrderDbContext db) =>
{
    var scheme = await db.GoldSchemes
        .Include(g => g.Instalments.OrderBy(i => i.InstalmentNumber))
        .Include(g => g.Redemption)
        .FirstOrDefaultAsync(g => g.Id == id);

    return scheme is null ? Results.NotFound() : Results.Ok(GoldSchemeAdminView.WithInstalments(scheme));
}).RequireAuthorization("Admin");

// ── Admin: Record a paid instalment ─────────────────────────────────────────
app.MapPost("/api/admin/gold-schemes/{id:guid}/instalments/{instalmentId:guid}/pay", async (
    Guid id,
    Guid instalmentId,
    PayInstalmentRequest body,
    OrderDbContext db) =>
{
    var scheme = await db.GoldSchemes
        .Include(g => g.Instalments)
        .FirstOrDefaultAsync(g => g.Id == id);
    if (scheme is null) return Results.NotFound();

    var instalment = scheme.Instalments.FirstOrDefault(i => i.Id == instalmentId);
    if (instalment is null) return Results.NotFound();
    if (instalment.Status == InstalmentStatus.Paid)
        return Results.Conflict(new { error = "Instalment already paid." });

    instalment.Status           = InstalmentStatus.Paid;
    instalment.PaidAt           = DateTime.UtcNow;
    instalment.PaymentReference = body.PaymentReference;
    instalment.PaymentMode      = body.PaymentMode;
    instalment.Notes            = body.Notes;

    // Recompute totals (exclude Bonus type)
    var paidInstalments = scheme.Instalments
        .Where(i => i.Status == InstalmentStatus.Paid && i.Status != InstalmentStatus.Bonus)
        .ToList();

    scheme.TotalPaid = paidInstalments.Sum(i => i.Amount);
    scheme.UpdatedAt = DateTime.UtcNow;

    // Check if all customer instalments are paid → mature the scheme
    var customerInstalments = scheme.Instalments
        .Where(i => i.Status != InstalmentStatus.Bonus)
        .ToList();

    bool allPaid = customerInstalments.All(i =>
        i.Status == InstalmentStatus.Paid || i.Status == InstalmentStatus.Waived);

    if (allPaid && scheme.Status == GoldSchemeStatus.Active)
    {
        scheme.Status         = GoldSchemeStatus.Matured;
        scheme.MaturedAt      = DateTime.UtcNow;
        scheme.BonusAmount    = scheme.MonthlyAmount * scheme.BonusMonths;
        scheme.RedeemableAmount = scheme.TotalPaid + scheme.BonusAmount;
    }

    await db.SaveChangesAsync();
    return Results.Ok(GoldSchemeAdminView.WithInstalments(scheme));
}).RequireAuthorization("Admin");

// ── Admin: Mark instalment missed / waived ───────────────────────────────────
app.MapPatch("/api/admin/gold-schemes/{id:guid}/instalments/{instalmentId:guid}", async (
    Guid id,
    Guid instalmentId,
    PatchInstalmentRequest body,
    OrderDbContext db) =>
{
    var scheme = await db.GoldSchemes
        .Include(g => g.Instalments)
        .FirstOrDefaultAsync(g => g.Id == id);
    if (scheme is null) return Results.NotFound();

    var instalment = scheme.Instalments.FirstOrDefault(i => i.Id == instalmentId);
    if (instalment is null) return Results.NotFound();

    instalment.Status = body.Status;
    instalment.Notes  = body.Notes ?? instalment.Notes;
    scheme.UpdatedAt  = DateTime.UtcNow;

    // Auto-default if too many missed
    var missedCount = scheme.Instalments.Count(i => i.Status == InstalmentStatus.Missed);
    if (missedCount >= 3 && scheme.Status == GoldSchemeStatus.Active)
        scheme.Status = GoldSchemeStatus.Defaulted;

    await db.SaveChangesAsync();
    return Results.Ok(new { instalment.Id, instalment.InstalmentNumber, Status = instalment.Status.ToString(), instalment.Notes });
}).RequireAuthorization("Admin");

// ── Admin: Redeem a matured scheme ───────────────────────────────────────────
app.MapPost("/api/admin/gold-schemes/{id:guid}/redeem", async (
    Guid id,
    RedeemGoldSchemeRequest body,
    OrderDbContext db,
    HttpContext ctx) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";

    var scheme = await db.GoldSchemes
        .Include(g => g.Redemption)
        .FirstOrDefaultAsync(g => g.Id == id);
    if (scheme is null) return Results.NotFound();
    if (scheme.Status != GoldSchemeStatus.Matured)
        return Results.BadRequest(new { error = "Scheme is not matured yet." });
    if (scheme.Redemption is not null)
        return Results.Conflict(new { error = "Scheme already redeemed." });

    var redemption = new GoldSchemeRedemption
    {
        Id             = Guid.NewGuid(),
        GoldSchemeId   = id,
        OrderId        = body.OrderId,
        AmountRedeemed = body.AmountRedeemed ?? scheme.RedeemableAmount,
        Notes          = body.Notes,
        RedeemedBy     = adminId,
        RedeemedAt     = DateTime.UtcNow,
    };

    db.GoldSchemeRedemptions.Add(redemption);
    scheme.Status    = GoldSchemeStatus.Redeemed;
    scheme.UpdatedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(new { scheme = GoldSchemeAdminView.Of(scheme), redemptionId = redemption.Id });
}).RequireAuthorization("Admin");

// ── Admin: Cancel a scheme ───────────────────────────────────────────────────
app.MapPost("/api/admin/gold-schemes/{id:guid}/cancel", async (
    Guid id,
    CancelGoldSchemeRequest body,
    OrderDbContext db,
    HttpContext ctx) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";

    var scheme = await db.GoldSchemes.FindAsync(id);
    if (scheme is null) return Results.NotFound();
    if (scheme.Status is GoldSchemeStatus.Redeemed or GoldSchemeStatus.Cancelled)
        return Results.Conflict(new { error = $"Scheme is already {scheme.Status}." });

    scheme.Status             = GoldSchemeStatus.Cancelled;
    scheme.CancellationReason = body.Reason;
    scheme.CancelledAt        = DateTime.UtcNow;
    scheme.CancelledBy        = adminId;
    scheme.UpdatedAt          = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(GoldSchemeAdminView.Of(scheme));
}).RequireAuthorization("Admin");

// ── Admin: Stats ─────────────────────────────────────────────────────────────
app.MapGet("/api/admin/gold-schemes/stats", async (OrderDbContext db) =>
{
    var byStatus = await db.GoldSchemes
        .GroupBy(g => g.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
        .ToListAsync();

    var totalCollected = await db.GoldSchemes
        .SumAsync(g => g.TotalPaid);

    var totalRedeemable = await db.GoldSchemes
        .Where(g => g.Status == GoldSchemeStatus.Matured)
        .SumAsync(g => g.RedeemableAmount);

    var dueSoon = await db.GoldSchemeInstalments
        .Where(i => i.Status == InstalmentStatus.Pending
                 && i.DueDate <= DateTime.UtcNow.AddDays(7))
        .CountAsync();

    return Results.Ok(new { byStatus, totalCollected, totalRedeemable, dueSoon });
}).RequireAuthorization("Admin");

// ── Customer: Get own gold schemes ───────────────────────────────────────────
app.MapGet("/api/gold-schemes", async (OrderDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var schemes = await db.GoldSchemes
        .Include(g => g.Instalments.OrderBy(i => i.InstalmentNumber))
        .Include(g => g.Redemption)
        .Where(g => g.UserId == userId)
        .OrderByDescending(g => g.CreatedAt)
        .ToListAsync();

    return Results.Ok(schemes.Select(GoldSchemeAdminView.WithInstalments));
}).RequireAuthorization();

// ── Customer: Get single gold scheme ────────────────────────────────────────
app.MapGet("/api/gold-schemes/{id:guid}", async (
    Guid id, OrderDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var scheme = await db.GoldSchemes
        .Include(g => g.Instalments.OrderBy(i => i.InstalmentNumber))
        .Include(g => g.Redemption)
        .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

    return scheme is null ? Results.NotFound() : Results.Ok(GoldSchemeAdminView.WithInstalments(scheme));
}).RequireAuthorization();

// ── Helpers ───────────────────────────────────────────────────────────────────
static async Task<string> GenerateGoldSchemeNumber(OrderDbContext db)
{
    var year = DateTime.UtcNow.Year;
    var seq  = await db.OrderSequenceNumbers.FindAsync(year * 10 + 2); // key: year*10+2 for GS
    if (seq is null)
    {
        seq = new OrderSequenceNumber { Year = year * 10 + 2, LastSequence = 0 };
        db.OrderSequenceNumbers.Add(seq);
    }
    seq.LastSequence++;
    await db.SaveChangesAsync();
    return $"GS-{year}-{seq.LastSequence:D5}";
}

// ── MOD-24 request records ────────────────────────────────────────────────────
/* ════════════════════════════════════════════════════════════════════════════
   MISSING ENDPOINTS — added to match frontend API calls
   ════════════════════════════════════════════════════════════════════════════ */

// ── Admin: bulk order status update ──────────────────────────────────────────
app.MapPost("/api/admin/orders/bulk-status", async (
    OrderDbContext db,
    HttpContext ctx,
    BulkStatusUpdateRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
    var orders = await db.Orders
        .Include(o => o.StatusHistory)
        .Where(o => req.OrderIds.Contains(o.Id))
        .ToListAsync();

    if (!Enum.TryParse<OrderStatus>(req.NewStatus, out var newStatus))
        return Results.BadRequest(new { error = "Invalid status value." });

    foreach (var order in orders)
    {
        var prevStatus = order.Status;
        order.Status = newStatus;
        order.StatusHistory.Add(new OrderStatusHistory
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            FromStatus = prevStatus,
            ToStatus = newStatus,
            ChangedAt = DateTime.UtcNow,
            ChangedBy = adminId,
            Note = "Bulk status update"
        });
    }

    await db.SaveChangesAsync();
    return Results.Ok(new { Updated = orders.Count });
})
.RequireAuthorization();

// ── Admin: update custom order notes (admin internal notes) ───────────────────
app.MapPatch("/api/admin/custom-orders/{id:guid}/notes", async (
    OrderDbContext db,
    HttpContext ctx,
    Guid id,
    UpdateCustomOrderNotesRequest req) =>
{
    var order = await db.CustomOrderRequests.FindAsync(id);
    if (order is null) return Results.NotFound();

    order.InternalNotes = req.AdminNotes;
    order.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { order.Id, adminNotes = order.InternalNotes });
})
.RequireAuthorization();

// ── Admin: mature a gold scheme ───────────────────────────────────────────────
app.MapPost("/api/admin/gold-schemes/{id:guid}/mature", async (
    OrderDbContext db,
    HttpContext ctx,
    Guid id) =>
{
    var scheme = await db.GoldSchemes.FindAsync(id);
    if (scheme is null) return Results.NotFound();
    if (scheme.Status != GoldSchemeStatus.Active)
        return Results.BadRequest(new { error = "Only active schemes can be matured." });

    scheme.Status = GoldSchemeStatus.Matured;
    scheme.MaturedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { scheme.Id, Status = scheme.Status.ToString() });
})
.RequireAuthorization();

// ── Admin: analytics overview ─────────────────────────────────────────────────
app.MapGet("/api/admin/analytics/overview", async (OrderDbContext db) =>
{
    var now = DateTime.UtcNow;
    var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
    var prevMonthStart = monthStart.AddMonths(-1);

    var totalRevenue      = await db.Orders.Where(o => o.Status == OrderStatus.Delivered).SumAsync(o => (decimal?)o.TotalAmount) ?? 0m;
    var revenueThisMonth  = await db.Orders.Where(o => o.Status == OrderStatus.Delivered && o.CreatedAt >= monthStart).SumAsync(o => (decimal?)o.TotalAmount) ?? 0m;
    var revenuePrevMonth  = await db.Orders.Where(o => o.Status == OrderStatus.Delivered && o.CreatedAt >= prevMonthStart && o.CreatedAt < monthStart).SumAsync(o => (decimal?)o.TotalAmount) ?? 0m;
    var revenueGrowth     = revenuePrevMonth == 0 ? 0 : Math.Round((double)((revenueThisMonth - revenuePrevMonth) / revenuePrevMonth * 100), 1);

    var totalOrders       = await db.Orders.CountAsync();
    var ordersThisMonth   = await db.Orders.Where(o => o.CreatedAt >= monthStart).CountAsync();
    var ordersPrevMonth   = await db.Orders.Where(o => o.CreatedAt >= prevMonthStart && o.CreatedAt < monthStart).CountAsync();
    var orderGrowth       = ordersPrevMonth == 0 ? 0 : Math.Round((double)((ordersThisMonth - ordersPrevMonth) / (double)ordersPrevMonth * 100), 1);

    var avgOrderValue     = totalOrders == 0 ? 0 : Math.Round(totalRevenue / totalOrders, 2);
    var pendingOrders     = await db.Orders.CountAsync(o => o.Status == OrderStatus.PaymentPending || o.Status == OrderStatus.VerificationPending);
    var activeSchemes     = await db.GoldSchemes.CountAsync(s => s.Status == GoldSchemeStatus.Active);

    return Results.Ok(new
    {
        TotalRevenue        = totalRevenue,
        RevenueThisMonth    = revenueThisMonth,
        RevenueGrowthPct    = revenueGrowth,
        TotalOrders         = totalOrders,
        OrdersThisMonth     = ordersThisMonth,
        OrderGrowthPct      = orderGrowth,
        AverageOrderValue   = avgOrderValue,
        TotalCustomers      = 0, // UserService owns this
        NewCustomersThisMonth = 0,
        PendingOrders       = pendingOrders,
        ActiveSchemes       = activeSchemes,
    });
})
.RequireAuthorization();

// ── Admin: revenue chart ──────────────────────────────────────────────────────
app.MapGet("/api/admin/analytics/revenue", async (OrderDbContext db, int days = 30) =>
{
    var from = DateTime.UtcNow.AddDays(-days).Date;
    var points = await db.Orders
        .Where(o => o.CreatedAt >= from && o.Status == OrderStatus.Delivered)
        .GroupBy(o => o.CreatedAt.Date)
        .Select(g => new { Date = g.Key, Revenue = g.Sum(o => o.TotalAmount), OrderCount = g.Count() })
        .OrderBy(p => p.Date)
        .ToListAsync();

    return Results.Ok(points.Select(p => new
    {
        date       = p.Date.ToString("yyyy-MM-dd"),
        revenue    = p.Revenue,
        orderCount = p.OrderCount,
    }));
})
.RequireAuthorization();

// ── Admin: top products ───────────────────────────────────────────────────────
app.MapGet("/api/admin/analytics/top-products", async (OrderDbContext db, int limit = 10) =>
{
    var top = await db.OrderItems
        .Where(i => i.Order.Status == OrderStatus.Delivered)
        .GroupBy(i => new { i.ProductId, i.ProductName })
        .Select(g => new
        {
            ProductId   = g.Key.ProductId,
            ProductName = g.Key.ProductName,
            ImageUrl    = (string?)null,
            TotalSold   = g.Sum(i => i.Quantity),
            TotalRevenue = g.Sum(i => i.ItemTotal),
        })
        .OrderByDescending(x => x.TotalRevenue)
        .Take(limit)
        .ToListAsync();

    return Results.Ok(top);
})
.RequireAuthorization();

// ── Admin: order funnel ───────────────────────────────────────────────────────
app.MapGet("/api/admin/analytics/funnel", async (OrderDbContext db) =>
{
    var counts = await db.Orders
        .GroupBy(o => o.Status)
        .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
        .ToListAsync();

    var stages = new[] { "Pending", "PaymentPending", "Confirmed", "Processing", "Shipped", "Delivered" };
    var result = stages.Select(s => new
    {
        stage = s,
        count = counts.FirstOrDefault(c => c.Status == s)?.Count ?? 0,
    });

    return Results.Ok(result);
})
.RequireAuthorization();

// ── Run DB migrations before starting ───────────────────────────────────────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<OrderDbContext>();
    await db.Database.MigrateAsync();
}

app.Run();

// ── Coupon evaluation helper (shared by validate + checkout) ─────────────────
// NOTE: must be a top-level statement — placed BEFORE all record declarations
static async Task<(bool ok, decimal discount, string? error)> EvaluateCoupon(
    string code,
    decimal subtotal,
    Guid userId,
    List<Guid>? productIds,
    OrderDbContext db)
{
    var coupon = await db.Coupons
        .Include(c => c.Usages)
        .FirstOrDefaultAsync(c => c.Code == code.Trim().ToUpperInvariant() && c.IsActive);

    if (coupon is null)
        return (false, 0, "Invalid or inactive coupon code.");

    var now = DateTime.UtcNow;
    if (coupon.ValidFrom.HasValue && now < coupon.ValidFrom)
        return (false, 0, "Coupon is not yet valid.");
    if (coupon.ValidUntil.HasValue && now > coupon.ValidUntil)
        return (false, 0, "Coupon has expired.");
    if (subtotal < coupon.MinOrderAmount)
        return (false, 0, $"Minimum order amount ₹{coupon.MinOrderAmount:N0} required.");

    // Global usage check
    if (coupon.MaxUses.HasValue && coupon.Usages.Count >= coupon.MaxUses)
        return (false, 0, "Coupon usage limit reached.");

    // Per-user check
    if (coupon.MaxUsesPerUser.HasValue)
    {
        var userCount = coupon.Usages.Count(u => u.UserId == userId);
        if (userCount >= coupon.MaxUsesPerUser)
            return (false, 0, "You have already used this coupon the maximum number of times.");
    }

    // Product/category scope (optional — if no restriction, applies to all)
    if (!string.IsNullOrWhiteSpace(coupon.ApplicableProductIdsJson) && productIds?.Count > 0)
    {
        var allowed = System.Text.Json.JsonSerializer.Deserialize<List<Guid>>(coupon.ApplicableProductIdsJson)!;
        if (!productIds.Any(id => allowed.Contains(id)))
            return (false, 0, "Coupon is not applicable to the items in your cart.");
    }

    // Calculate discount
    decimal discount = coupon.Type switch
    {
        CouponType.Flat       => Math.Min(coupon.Value, subtotal),
        CouponType.Percentage => Math.Round(subtotal * coupon.Value / 100m, 2),
        CouponType.FreeShipping => 0m, // shipping not modelled yet
        _ => 0m,
    };

    if (coupon.MaxDiscountAmount.HasValue)
        discount = Math.Min(discount, coupon.MaxDiscountAmount.Value);

    return (true, discount, null);
}

// ── Moved records (must follow app.Run() in minimal API files) ───────────────

// Field names match the frontend's CreateCustomOrderPayload interface
record CreateCustomOrderRequest(
    string    ProductType,         // maps to JewelleryType
    string?   Description,         // maps to DesignDescription
    string?   MetalPreference,
    string?   PurityPreference,    // informational; stored in MetalPreference suffix
    string?   GemstonePreferences, // maps to StonePreference
    decimal?  BudgetMin,
    decimal?  BudgetMax,
    string[]? ReferenceImageUrls,  // serialised to ReferenceImagesJson
    string?   CallbackDate,
    string?   CallbackTimeSlot
);

record CustomerQuoteResponse(bool Accept, string? RejectionReason);
record ApprovePieceRequest(string? Note);
record SendCustomOrderMessageRequest(string Body, string? AttachmentsJson, bool? AskingQuestion);

record AdminUpdateCustomOrderStatusRequest(
    CustomOrderStatus NewStatus,
    string?           Note,
    string?           ProductionNotes,
    string?           WipPhotosJson,
    DateTime?         EstimatedCompletionDate,
    string?           AssignedTo
);

record AdminSendQuoteRequest(
    decimal   QuotedAmount,
    decimal   AdvanceAmount,
    string?   QuoteNotes,
    DateTime? QuoteValidUntil,
    DateTime? EstimatedCompletionDate
);

record AdminFulfilCustomOrderRequest(Guid? LinkedOrderId);
record CancelCustomOrderRequest(string Reason);

record CreateShipmentAdminRequest(
    string   CustomerName,
    string   CustomerPhone,
    string   CustomerEmail,
    string   AddressLine1,
    string?  AddressLine2,
    string   City,
    string   State,
    string   PostalCode,
    string?  Country,
    decimal  WeightKg,
    decimal  LengthCm,
    decimal  WidthCm,
    decimal  HeightCm,
    decimal? DeclaredValue
);

record ManualShipmentStatusRequest(ShipmentStatus Status, string? Note);

record ShiprocketWebhookPayload(
    string? AwbCode,
    string? CurrentStatus,
    string? StatusDate,
    string? City,
    string? EtaDate
);

record CreateGoldSchemeRequest(
    Guid    UserId,
    string  CustomerName,
    string  CustomerEmail,
    string  CustomerPhone,
    decimal MonthlyAmount,
    int?    DurationMonths,
    int?    BonusMonths,
    int?    DueDayOfMonth,
    DateTime? StartDate
);

record PayInstalmentRequest(
    string? PaymentReference,
    string? PaymentMode,
    string? Notes
);

record PatchInstalmentRequest(InstalmentStatus Status, string? Notes);

record RedeemGoldSchemeRequest(
    Guid?    OrderId,
    decimal? AmountRedeemed,
    string?  Notes
);

record CancelGoldSchemeRequest(string Reason);
record BulkStatusUpdateRequest(List<Guid> OrderIds, string NewStatus);
record UpdateCustomOrderNotesRequest(string? AdminNotes);

record CancelOrderRequest(string? Reason);
record ReturnOrderRequest(string? Reason);

// MOD-11 request records
record ApproveReturnRequest(string? Note);
record RejectReturnRequest(string Reason);
record ReturnPickupRequest(string? CourierName, string? TrackingId);
record InitiateRefundRequest(decimal? Amount, string? Note);
record CompleteRefundRequest(string? TransactionId);
record UpdateShippingRequest(
    string CourierName,
    string TrackingId,
    string? TrackingUrl,
    DateTime? EstimatedDeliveryDate
);

record ValidateOrderPriceRequest(
    List<ValidateOrderItemDto> Items
);

record ValidateOrderItemDto(
    Guid ProductId,
    int Quantity,
    decimal ClientUnitPrice
);


record PaymentLinkResponse(string PaymentUrl);

record PaymentExpiredNotification(
    Guid OrderId,
    Guid UserId,
    decimal Amount,
    DateTime ExpiredAt
);

record DeliveryPromisePreviewRequestDto(
    List<DeliveryPromisePreviewItemDto> Items
);

record DeliveryPromisePreviewItemDto(
    Guid ProductId,
    int Quantity
);

// MOD-08: price breakdown from ProductService internal endpoint
/// <summary>
/// PRD MOD-13 FR-13-05 [CRITICAL]: ProductService FinalPrice is GST-INCLUSIVE.
/// Splits a GST-inclusive unit price into its pre-GST amount and the 3% / 5% GST parts,
/// so orders never add GST on top of a price that already contains it.
/// </summary>
static class OrderLinePricing
{
    public static async Task<(decimal LineExGst, decimal GstMetal, decimal GstMaking)> SplitAsync(
        HttpClient productClient, Guid variantId, decimal unitPriceInclGst, int quantity)
    {
        decimal unitGstMetal, unitGstMaking;
        try
        {
            var b = await productClient.GetFromJsonAsync<PriceBreakupDto>(
                $"/api/internal/variants/{variantId}/price-breakdown");
            if (b is null) throw new InvalidOperationException();
            unitGstMetal  = b.GstMetal;
            unitGstMaking = b.GstMaking;
        }
        catch
        {
            // Breakdown unavailable: treat the whole price as metal-rated (3%) so the total stays correct.
            unitGstMetal  = unitPriceInclGst - unitPriceInclGst / 1.03m;
            unitGstMaking = 0m;
        }

        var gstMetal  = Math.Round(unitGstMetal  * quantity, 2);
        var gstMaking = Math.Round(unitGstMaking * quantity, 2);
        var lineExGst = unitPriceInclGst * quantity - gstMetal - gstMaking;
        return (lineExGst, gstMetal, gstMaking);
    }
}

record PriceBreakupDto(
    decimal MetalCost,
    decimal WastageCost,
    decimal MakingCharge,
    decimal DiamondCost,
    decimal GemstoneCost,
    decimal GstMetal,
    decimal GstMaking,
    decimal TotalGst,
    decimal FinalPrice
);
// ── MOD-14 request records ────────────────────────────────────────────────────
record CreateCouponRequest(
    string Code,
    string? Description,
    string Type,           // Flat | Percentage | FreeShipping
    decimal Value,
    decimal? MaxDiscountAmount,
    decimal? MinOrderAmount,
    int? MaxUses,
    int? MaxUsesPerUser,
    DateTime? ValidFrom,
    DateTime? ValidUntil,
    List<Guid>? ApplicableCategoryIds,
    List<Guid>? ApplicableProductIds
);

record PatchCouponRequest(bool? IsActive, DateTime? ValidUntil, int? MaxUses);
record ValidateCouponRequest(string Code, decimal Subtotal, List<Guid>? ProductIds);


/// <summary>Gold scheme in the shape the admin Gold Schemes page reads (no entity back-references).</summary>
static class GoldSchemeAdminView
{
    public static object Of(GoldScheme g) => Build(g, false);
    public static object WithInstalments(GoldScheme g) => Build(g, true);

    static object Build(GoldScheme g, bool withInstalments)
    {
        var inst = g.Instalments ?? new List<GoldSchemeInstalment>();
        return new
        {
            g.Id,
            g.SchemeNumber,
            g.UserId,
            g.CustomerName,
            g.CustomerEmail,
            g.CustomerPhone,
            PlanName             = $"{g.DurationMonths}+{g.BonusMonths} Gold Savings",
            g.MonthlyAmount,
            g.DurationMonths,
            g.BonusMonths,
            PaidInstalmentsCount = inst.Count(i => i.Status == InstalmentStatus.Paid),
            g.TotalPaid,
            TargetAmount         = g.MonthlyAmount * g.DurationMonths,
            g.BonusAmount,
            g.RedeemableAmount,
            Status               = g.Status.ToString(),
            g.StartDate,
            MaturityDate         = g.ExpectedEndDate,
            g.ExpectedEndDate,
            g.CreatedAt,
            Instalments          = withInstalments
                ? inst.OrderBy(i => i.InstalmentNumber).Select(i => (object)new
                  {
                      i.Id,
                      i.InstalmentNumber,
                      i.DueDate,
                      i.Amount,
                      Status     = i.Status.ToString(),
                      i.PaidAt,
                      PaymentRef = i.PaymentReference,
                      i.PaymentReference,
                      i.PaymentMode,
                  }).ToList()
                : null,
        };
    }
}
