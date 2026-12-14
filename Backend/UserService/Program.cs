using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.IdentityModel.Tokens;
using System;
using System.Net.Mail;
using System.Security.Claims;
using System.Text;
using UserService.Data;
using UserService.DTOs;
using UserService.IService;
using UserService.Models;
using UserService.Service;
using UserService.Services;

var builder = WebApplication.CreateBuilder(args);

/* ---------- CORS ---------- */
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


/* ---------- SERVICES ---------- */

// JWT Service
builder.Services.AddScoped<JwtService>();

// Cache (OTP storage)
builder.Services.AddDistributedMemoryCache();

// Outgoing request URLs carry secrets (the 2Factor URL holds the API key and the OTP): never log them
builder.Logging.AddFilter("System.Net.Http.HttpClient", LogLevel.Warning);

// OTP service
builder.Services.AddHttpClient();

builder.Services.AddScoped<ISMSService, SMSService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<OtpCacheService>();
builder.Services.AddScoped<EmailVerificationCacheService>();
builder.Services.AddScoped<PasswordResetCacheService>();


/* ---------- AUTH ---------- */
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

/* ---------- DATABASE ---------- */
builder.Services.AddDbContext<AuthDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
           .ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning))
);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();
app.UseRouting();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

/* ============================================================
   EMAIL + PASSWORD LOGIN
   ============================================================ */

app.MapGet("/api/auth/me", async (ClaimsPrincipal user, AuthDbContext db) =>
{
    if (!user.Identity?.IsAuthenticated ?? true)
        return Results.Unauthorized();

    // Current details from the database (the token's copy can be out of date)
    var idText = user.FindFirstValue(ClaimTypes.NameIdentifier);
    var row = Guid.TryParse(idText, out var id)
        ? await db.Users.AsNoTracking().Where(u => u.Id == id)
            .Select(u => new { u.FullName, u.Email, u.PhoneNumber, u.Role, u.IsEmailVerified, u.IsMobileVerified })
            .FirstOrDefaultAsync()
        : null;

    return Results.Ok(new
    {
        userId = idText,
        email = row?.Email ?? user.FindFirstValue(ClaimTypes.Email),
        phone = row?.PhoneNumber ?? user.FindFirstValue(ClaimTypes.MobilePhone),
        name = row?.FullName ?? user.FindFirstValue(ClaimTypes.Name),
        role = row?.Role ?? user.FindFirstValue(ClaimTypes.Role),
        isEmailVerified = row?.IsEmailVerified ?? false,
        isMobileVerified = row?.IsMobileVerified ?? false,
    });
})
.RequireAuthorization();




app.MapPost("/api/auth/login", async (
    AuthDbContext db,
    JwtService jwtService,
    LoginRequest request) =>
{
    if (!IsValidEmail(request.Email))
        return Results.BadRequest("Invalid email format");

    var user = await db.Users.FirstOrDefaultAsync(u => u.Email == request.Email);

    if (user == null || string.IsNullOrEmpty(user.Password))
        return Results.Unauthorized();

    if (!BCrypt.Net.BCrypt.Verify(request.Password, user.Password))
        return Results.Unauthorized();

    var token = jwtService.GenerateToken(user);
    return Results.Ok(new
    {
        token,
        role = user.Role,
        isEmailVerified = user.IsEmailVerified
    });
})
.DisableAntiforgery();

/* ============================================================
   SEND OTP
   ============================================================ */
app.MapPost("/api/auth/send-otp", async (
    SendOtpRequest req,
    OtpCacheService otpService,
    IWebHostEnvironment env
) =>
{
    var phone = OtpCacheService.NormalizePhone(req.PhoneNumber);
    if (phone == null)
        return Results.BadRequest(new { error = "Enter a valid 10-digit mobile number." });

    return await otpService.GenerateOtpAsync(phone, env.IsDevelopment()) switch
    {
        OtpCacheService.SendResult.Sent          => Results.Ok(new { message = "OTP sent", resendAfterSeconds = 30 }),
        OtpCacheService.SendResult.TooSoon       => Results.Json(new { error = "Please wait 30 seconds before asking for another code." }, statusCode: 429),
        OtpCacheService.SendResult.DailyLimit    => Results.Json(new { error = "Too many codes today for this number. Try again tomorrow or sign in with email." }, statusCode: 429),
        OtpCacheService.SendResult.NotConfigured => Results.Json(new { error = "Sign-in by phone isn't available right now." }, statusCode: 503),
        _                                        => Results.Json(new { error = "Couldn't send the SMS. Please try again." }, statusCode: 502),
    };
})
.DisableAntiforgery();

/* ============================================================
   VERIFY OTP: signs in, or creates the account on first use
   ============================================================ */
app.MapPost("/api/auth/verify-otp", async (
    VerifyOtpDto req,
    OtpCacheService otpService,
    JwtService jwtService,
    AuthDbContext db
) =>
{
    var phone = OtpCacheService.NormalizePhone(req.PhoneNumber);
    if (phone == null || string.IsNullOrWhiteSpace(req.Otp))
        return Results.BadRequest(new { error = "Invalid or expired code." });

    if (!await otpService.VerifyOtpAsync(phone, req.Otp.Trim()))
        return Results.BadRequest(new { error = "Invalid or expired code." });

    // Older accounts may have the number saved as +91…/91…
    var user = await db.Users.FirstOrDefaultAsync(u =>
        u.PhoneNumber == phone || u.PhoneNumber == "+91" + phone || u.PhoneNumber == "91" + phone);

    if (user == null)
    {
        user = new User
        {
            Id = Guid.NewGuid(),
            PhoneNumber = phone,
            AuthProvider = "Phone",
            Role = "Customer",
            CreatedAt = DateTime.UtcNow,
        };
        db.Users.Add(user);
    }
    user.IsMobileVerified = true;
    user.LastLoginAt = DateTime.UtcNow;
    await db.SaveChangesAsync();

    var token = jwtService.GenerateToken(user);
    return Results.Ok(new { token, role = user.Role });
})
.DisableAntiforgery();

/* ============================================================
   GOOGLE SIGN-IN: the website sends the ID token Google gave it; we check it
   with Google, then sign in (or create) the account with that verified email.
   Off until Google:ClientId is set.
   ============================================================ */
app.MapPost("/api/auth/google", async (
    GoogleSignInRequest req,
    IConfiguration config,
    JwtService jwtService,
    AuthDbContext db,
    ILogger<Program> log
) =>
{
    var clientId = config["Google:ClientId"];
    if (string.IsNullOrWhiteSpace(clientId))
        return Results.Json(new { error = "Google sign-in isn't available right now." }, statusCode: 503);

    Google.Apis.Auth.GoogleJsonWebSignature.Payload payload;
    try
    {
        payload = await Google.Apis.Auth.GoogleJsonWebSignature.ValidateAsync(req.Credential,
            new Google.Apis.Auth.GoogleJsonWebSignature.ValidationSettings { Audience = new[] { clientId } });
    }
    catch (Exception ex)
    {
        log.LogWarning(ex, "Rejected Google sign-in token");
        return Results.Json(new { error = "Google sign-in failed. Please try again." }, statusCode: 401);
    }

    if (!payload.EmailVerified || string.IsNullOrWhiteSpace(payload.Email))
        return Results.Json(new { error = "Your Google account's email isn't verified." }, statusCode: 401);

    var email = payload.Email.Trim().ToLowerInvariant();
    var user = await db.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == email);

    if (user == null)
    {
        user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            FullName = payload.Name ?? "",
            AuthProvider = "Google",
            Role = "Customer",
            CreatedAt = DateTime.UtcNow,
        };
        db.Users.Add(user);
    }
    // Google has confirmed the address, so an existing email account can sign in with Google too
    if (!user.IsEmailVerified) { user.IsEmailVerified = true; user.EmailVerifiedAt = DateTime.UtcNow; }
    if (string.IsNullOrWhiteSpace(user.FullName) && !string.IsNullOrWhiteSpace(payload.Name)) user.FullName = payload.Name;
    user.LastLoginAt = DateTime.UtcNow;
    await db.SaveChangesAsync();

    var token = jwtService.GenerateToken(user);
    return Results.Ok(new { token, role = user.Role });
})
.DisableAntiforgery();

/* Which sign-in methods the website should show */
app.MapGet("/api/auth/providers", (IConfiguration config, IWebHostEnvironment env) => Results.Ok(new
{
    googleClientId = string.IsNullOrWhiteSpace(config["Google:ClientId"]) ? null : config["Google:ClientId"],
    phoneOtp = !string.IsNullOrWhiteSpace(config["TwoFactor:ApiKey"]) || env.IsDevelopment(),
}));

/* ============================================================
   EMAIL REGISTRATION
   ============================================================ */

app.MapPost("/api/auth/register", async (
RegisterUserDto dto,
AuthDbContext db,
EmailVerificationCacheService emailTokenService,
IEmailService emailService
) =>
{
    if (!IsValidEmail(dto.Email))
        return Results.BadRequest("Invalid email");

    if (await db.Users.AnyAsync(u => u.Email == dto.Email))
        return Results.BadRequest("Email already registered");

    var user = new User
    {
        Id = Guid.NewGuid(),
        FullName = dto.FullName,
        Email = dto.Email,
        PhoneNumber = dto.PhoneNumber,
        Password = BCrypt.Net.BCrypt.HashPassword(dto.Password),
        Role = "Customer",
        AuthProvider = "Local",
        IsEmailVerified = false,
        CreatedAt = DateTime.UtcNow
    };

    db.Users.Add(user);
    await db.SaveChangesAsync();

    var token = await emailTokenService.GenerateAsync(user.Id);

    var link =
        $"{app.Configuration["App:PublicUrl"]?.TrimEnd('/') ?? "http://localhost:5173"}/verify-email?uid={user.Id}&token={Uri.EscapeDataString(token)}";

    await emailService.SendAsync(
        user.Email,
        "Verify your email",
        $"""
        <p>Welcome to our jewellery store.</p>
        <p>Please verify your email to continue:</p>
        <p><a href="{link}">Verify Email</a></p>
        """
    );

    return Results.Ok("Verification email sent");
})
.DisableAntiforgery();


app.MapGet("/api/auth/verify-email", async (
Guid uid,
string token,
AuthDbContext db,
EmailVerificationCacheService emailTokenService
) =>
{
    var user = await db.Users.FirstOrDefaultAsync(u => u.Id == uid);
    if (user == null) return Results.BadRequest("Invalid user");

    if (user.IsEmailVerified)
        return Results.Ok("Email already verified");

    var valid = await emailTokenService.VerifyAsync(uid, token);
    if (!valid)
        return Results.BadRequest("Invalid or expired verification link");

    user.IsEmailVerified = true;
    user.EmailVerifiedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();

    return Results.Ok("Email verified successfully");
});


// ── Forgot Password ───────────────────────────────────────────────────────────
app.MapPost("/api/auth/forgot-password", async (
    ForgotPasswordDto dto,
    AuthDbContext db,
    PasswordResetCacheService resetService,
    IEmailService emailService
) =>
{
    // Always return 200 so we don't reveal whether the email exists.
    var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
    if (user == null) return Results.Ok("If that email is registered you will receive a link shortly");

    var token = await resetService.GenerateAsync(user.Id);
    var link = $"{app.Configuration["App:PublicUrl"]?.TrimEnd('/') ?? "http://localhost:5173"}/reset-password?uid={user.Id}&token={Uri.EscapeDataString(token)}";

    await emailService.SendAsync(
        user.Email,
        "Reset your password — Annapurna Jewellers",
        $"""
        <p>Hi {user.FullName},</p>
        <p>We received a request to reset your password. Click the link below — it expires in 15 minutes:</p>
        <p><a href="{link}">Reset Password</a></p>
        <p>If you did not request this, you can safely ignore this email.</p>
        """
    );

    return Results.Ok("If that email is registered you will receive a link shortly");
})
.DisableAntiforgery();


// ── Reset Password ────────────────────────────────────────────────────────────
app.MapPost("/api/auth/reset-password", async (
    ResetPasswordDto dto,
    AuthDbContext db,
    PasswordResetCacheService resetService
) =>
{
    if (!Guid.TryParse(dto.Uid, out var uid))
        return Results.BadRequest("Invalid request");

    var valid = await resetService.VerifyAsync(uid, dto.Token);
    if (!valid)
        return Results.BadRequest("Reset link is invalid or has expired");

    var user = await db.Users.FirstOrDefaultAsync(u => u.Id == uid);
    if (user == null)
        return Results.BadRequest("Invalid request");

    user.Password = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
    await db.SaveChangesAsync();
    await resetService.InvalidateAsync(uid);

    return Results.Ok("Password reset successfully");
})
.DisableAntiforgery();


app.MapGet("/api/site/experience", async (AuthDbContext db) =>
{
    var config = await db.SiteConfig.FirstAsync();
    return Results.Ok(new { mode = config.ExperienceMode });
});

app.MapPut("/api/admin/site/experience",
async (UpdateExperienceRequest req, AuthDbContext db) =>
{
var allowed = new[] { "default", "festive", "dhanteras", "diwali", "occasion", "newyear", "pujo", "dussehra", "akshaya", "baisakh" };

if (!allowed.Contains(req.Mode))
return Results.BadRequest("Invalid experience mode");

var config = await db.SiteConfig.FirstAsync();
config.ExperienceMode = req.Mode;
config.UpdatedAt = DateTime.UtcNow;

await db.SaveChangesAsync();
return Results.Ok();
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));


app.MapGet("/api/account/addresses", async (
    ClaimsPrincipal user,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var addresses = await db.Addresses
        .Where(a => a.UserId == userId)
        .OrderByDescending(a => a.CreatedAt)
        .ToListAsync();

    return Results.Ok(addresses);
})
.RequireAuthorization();


app.MapPost("/api/account/addresses", async (
    ClaimsPrincipal user,
    Address address,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    address.Id = Guid.NewGuid();
    address.UserId = userId;
    address.CreatedAt = DateTime.UtcNow;

    db.Addresses.Add(address);
    await db.SaveChangesAsync();

    return Results.Ok(address);
})
.RequireAuthorization()
.DisableAntiforgery();


app.MapPut("/api/account/addresses/{id}", async (
    Guid id,
    ClaimsPrincipal user,
    Address updated,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var address = await db.Addresses
        .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId);

    if (address == null)
        return Results.NotFound();

    address.Label = updated.Label;
    address.RecipientName = updated.RecipientName;
    address.RecipientPhone = updated.RecipientPhone;
    address.AddressLine1 = updated.AddressLine1;
    address.AddressLine2 = updated.AddressLine2;
    address.City = updated.City;
    address.State = updated.State;
    address.PostalCode = updated.PostalCode;
    address.Country = updated.Country;
    address.IsDefaultShipping = updated.IsDefaultShipping;
    address.IsDefaultBilling = updated.IsDefaultBilling;

    await db.SaveChangesAsync();
    return Results.Ok(address);
})
.RequireAuthorization()
.DisableAntiforgery();


app.MapDelete("/api/account/addresses/{id}", async (
    Guid id,
    ClaimsPrincipal user,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var address = await db.Addresses
        .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId);

    if (address == null)
        return Results.NotFound();

    db.Addresses.Remove(address);
    await db.SaveChangesAsync();

    return Results.Ok();
})
.RequireAuthorization();


app.MapGet("/api/account/family", async (
    ClaimsPrincipal user,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var profiles = await db.FamilyProfiles
        .Where(fp => fp.UserId == userId)
        .OrderBy(fp => fp.CreatedAt)
        .ToListAsync();

    return Results.Ok(profiles);
})
.RequireAuthorization();


app.MapPost("/api/account/family", async (
    ClaimsPrincipal user,
    FamilyProfile profile,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    profile.Id = Guid.NewGuid();
    profile.UserId = userId;
    profile.CreatedAt = DateTime.UtcNow;

    db.FamilyProfiles.Add(profile);
    await db.SaveChangesAsync();

    return Results.Ok(profile);
})
.RequireAuthorization()
.DisableAntiforgery();


app.MapPut("/api/account/family/{id}", async (
    Guid id,
    ClaimsPrincipal user,
    FamilyProfile updated,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var profile = await db.FamilyProfiles
        .FirstOrDefaultAsync(fp => fp.Id == id && fp.UserId == userId);

    if (profile == null)
        return Results.NotFound();

    profile.Label = updated.Label;
    profile.Gender = updated.Gender;
    profile.Relationship = updated.Relationship;
    profile.DateOfBirth = updated.DateOfBirth;
    profile.RingSize = updated.RingSize;
    profile.BangleSize = updated.BangleSize;
    profile.JewelleryPreferences = updated.JewelleryPreferences;
    profile.Notes = updated.Notes;

    await db.SaveChangesAsync();
    return Results.Ok(profile);
})
.RequireAuthorization()
.DisableAntiforgery();


app.MapDelete("/api/account/family/{id}", async (
    Guid id,
    ClaimsPrincipal user,
    AuthDbContext db
) =>
{
    var userId = Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var profile = await db.FamilyProfiles
        .FirstOrDefaultAsync(fp => fp.Id == id && fp.UserId == userId);

    if (profile == null)
        return Results.NotFound();

    db.FamilyProfiles.Remove(profile);
    await db.SaveChangesAsync();

    return Results.Ok();
})
.RequireAuthorization();




/* ════════════════════════════════════════════════════════════════════════════
   MOD-18 — Admin Dashboard: User & Loyalty Analytics
   ════════════════════════════════════════════════════════════════════════════ */

// ── GET /api/admin/dashboard/users  —  user growth + loyalty + gold KPIs ──
// ── GET /api/admin/dashboard/users/lookup?phone=  —  find a customer by mobile (gold-scheme enrolment)
app.MapGet("/api/admin/dashboard/users/lookup", async (string phone, AuthDbContext db) =>
{
    var digits = new string((phone ?? "").Where(char.IsDigit).ToArray());
    if (digits.Length < 10) return Results.BadRequest(new { error = "Enter a 10-digit mobile number." });
    var last10 = digits[^10..];
    var candidates = await db.Users.AsNoTracking()
        .Where(u => u.PhoneNumber != null && u.PhoneNumber.EndsWith(last10))
        .Select(u => new { u.Id, u.FullName, u.Email, u.PhoneNumber })
        .ToListAsync();
    var user = candidates.FirstOrDefault(u => new string(u.PhoneNumber!.Where(char.IsDigit).ToArray()).EndsWith(last10));
    return user is null
        ? Results.NotFound(new { error = "No customer account with that mobile number." })
        : Results.Ok(user);
})
.RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapGet("/api/admin/dashboard/users", async (
    AuthDbContext db,
    int days = 30) =>
{
    var since = DateTime.UtcNow.AddDays(-days);

    // New registrations in window
    var newUsers = await db.Users.CountAsync(u => u.CreatedAt >= since);
    var totalUsers = await db.Users.CountAsync();

    // Users by auth provider
    var byProvider = await db.Users
        .GroupBy(u => u.AuthProvider)
        .Select(g => new { Provider = g.Key, Count = g.Count() })
        .ToListAsync();

    // Loyalty tier distribution
    var tierDist = await db.LoyaltyAccounts
        .GroupBy(a => a.Tier)
        .Select(g => new { Tier = g.Key.ToString(), Count = g.Count(), TotalPoints = g.Sum(a => a.PointsBalance) })
        .ToListAsync();

    var loyaltySummary = await db.LoyaltyAccounts
        .GroupBy(_ => 1)
        .Select(g => new
        {
            TotalAccounts         = g.Count(),
            TotalPointsIssued     = g.Sum(a => a.LifetimePointsEarned),
            TotalPointsOutstanding = g.Sum(a => a.PointsBalance),
        })
        .FirstOrDefaultAsync();

    // Gold Savings Scheme stats
    var goldStats = await db.GoldSavingsSchemes
        .GroupBy(s => s.Status)
        .Select(g => new
        {
            Status       = g.Key.ToString(),
            Count        = g.Count(),
            TotalPaid    = g.Sum(s => s.TotalPaid),
            TotalWeightG = g.Sum(s => s.TotalWeightAccumulatedGrams),
        })
        .ToListAsync();

    var goldActive = await db.GoldSavingsSchemes
        .Where(s => s.Status == GoldSchemeStatus.Active)
        .GroupBy(_ => 1)
        .Select(g => new
        {
            ActiveSchemes   = g.Count(),
            MonthlyCommitted = g.Sum(s => s.MonthlyAmount),
        })
        .FirstOrDefaultAsync();

    return Results.Ok(new
    {
        WindowDays      = days,
        TotalUsers      = totalUsers,
        NewUsers        = newUsers,
        ByAuthProvider  = byProvider,
        Loyalty = new
        {
            TierDistribution = tierDist,
            Summary          = loyaltySummary ?? new { TotalAccounts = 0, TotalPointsIssued = 0, TotalPointsOutstanding = 0 },
        },
        GoldScheme = new
        {
            ByStatus       = goldStats,
            ActiveSummary  = goldActive ?? new { ActiveSchemes = 0, MonthlyCommitted = 0m },
        },
        AsOf = DateTime.UtcNow,
    });
})
.RequireAuthorization();

/* ════════════════════════════════════════════════════════════════════════════
   MOD-15 — Loyalty & Gold Savings Scheme endpoints
   ════════════════════════════════════════════════════════════════════════════ */

// ── Helpers ──────────────────────────────────────────────────────────────────
static LoyaltyTier CalcTier(int lifetimePoints) => lifetimePoints switch
{
    >= 50000 => LoyaltyTier.Platinum,
    >= 20000 => LoyaltyTier.Gold,
    >= 5000  => LoyaltyTier.Silver,
    _        => LoyaltyTier.Bronze,
};

// ── GET /api/loyalty  —  current balance + tier ───────────────────────────
app.MapGet("/api/loyalty", async (AuthDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var acct = await db.LoyaltyAccounts
        .FirstOrDefaultAsync(a => a.UserId == userId);

    if (acct == null)
        return Results.Ok(new { PointsBalance = 0, Tier = "Bronze", LifetimePointsEarned = 0 });

    return Results.Ok(new
    {
        acct.PointsBalance,
        Tier = acct.Tier.ToString(),
        acct.LifetimePointsEarned,
        acct.UpdatedAt,
    });
})
.RequireAuthorization();

// ── GET /api/loyalty/transactions  —  ledger (paginated) ─────────────────
app.MapGet("/api/loyalty/transactions", async (
    AuthDbContext db, HttpContext ctx,
    int page = 1, int pageSize = 20) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var acct = await db.LoyaltyAccounts.FirstOrDefaultAsync(a => a.UserId == userId);
    if (acct == null) return Results.Ok(new { TotalCount = 0, Items = Array.Empty<object>() });

    var query = db.LoyaltyTransactions
        .Where(t => t.LoyaltyAccountId == acct.Id)
        .OrderByDescending(t => t.CreatedAt);

    var total = await query.CountAsync();
    var items = await query
        .Skip((page - 1) * pageSize).Take(pageSize)
        .Select(t => new
        {
            t.Id, Type = t.Type.ToString(), t.Points, t.BalanceAfter,
            t.OrderId, t.Note, t.CreatedAt,
        })
        .ToListAsync();

    return Results.Ok(new { TotalCount = total, Page = page, PageSize = pageSize, Items = items });
})
.RequireAuthorization();

// ── POST /api/loyalty/earn  —  internal: order delivered callback ─────────
app.MapPost("/api/loyalty/earn", async (
    AuthDbContext db, LoyaltyEarnRequest req) =>
{
    // 1 point per ₹100 spent (rounded down)
    var pointsToEarn = (int)(req.OrderTotal / 100m);
    if (pointsToEarn <= 0)
        return Results.Ok(new { Earned = 0 });

    var acct = await db.LoyaltyAccounts
        .FirstOrDefaultAsync(a => a.UserId == req.UserId);

    if (acct == null)
    {
        acct = new LoyaltyAccount
        {
            UserId    = req.UserId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        db.LoyaltyAccounts.Add(acct);
        await db.SaveChangesAsync();
    }

    acct.PointsBalance        += pointsToEarn;
    acct.LifetimePointsEarned += pointsToEarn;
    acct.Tier      = CalcTier(acct.LifetimePointsEarned);
    acct.UpdatedAt = DateTime.UtcNow;

    db.LoyaltyTransactions.Add(new LoyaltyTransaction
    {
        LoyaltyAccountId = acct.Id,
        Type             = LoyaltyTxnType.Earn,
        Points           = pointsToEarn,
        BalanceAfter     = acct.PointsBalance,
        OrderId          = req.OrderId,
        Note             = $"Earned on order ₹{req.OrderTotal:N2}",
        CreatedAt        = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok(new { Earned = pointsToEarn, NewBalance = acct.PointsBalance, Tier = acct.Tier.ToString() });
});

// ── POST /api/loyalty/redeem  —  spend points at checkout ────────────────
app.MapPost("/api/loyalty/redeem", async (
    AuthDbContext db, HttpContext ctx, LoyaltyRedeemRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var acct = await db.LoyaltyAccounts.FirstOrDefaultAsync(a => a.UserId == userId);
    if (acct == null || acct.PointsBalance < req.Points)
        return Results.BadRequest(new { error = "Insufficient loyalty points." });

    acct.PointsBalance -= req.Points;
    acct.UpdatedAt      = DateTime.UtcNow;

    db.LoyaltyTransactions.Add(new LoyaltyTransaction
    {
        LoyaltyAccountId = acct.Id,
        Type             = LoyaltyTxnType.Redeem,
        Points           = -req.Points,
        BalanceAfter     = acct.PointsBalance,
        OrderId          = req.OrderId,
        Note             = req.Note ?? "Redeemed at checkout",
        CreatedAt        = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok(new { RedeemedValue = req.Points, NewBalance = acct.PointsBalance });
})
.RequireAuthorization();

// ── POST /api/admin/loyalty/adjust  —  manual admin adjustment ───────────
app.MapPost("/api/admin/loyalty/adjust", async (
    AuthDbContext db, HttpContext ctx, LoyaltyAdjustRequest req) =>
{
    var adminId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    var acct = await db.LoyaltyAccounts.FirstOrDefaultAsync(a => a.UserId == req.UserId);
    if (acct == null) return Results.NotFound(new { error = "Loyalty account not found." });

    acct.PointsBalance        += req.Points;  // negative to deduct
    if (req.Points > 0) acct.LifetimePointsEarned += req.Points;
    acct.Tier      = CalcTier(acct.LifetimePointsEarned);
    acct.UpdatedAt = DateTime.UtcNow;

    db.LoyaltyTransactions.Add(new LoyaltyTransaction
    {
        LoyaltyAccountId = acct.Id,
        Type             = LoyaltyTxnType.Adjustment,
        Points           = req.Points,
        BalanceAfter     = acct.PointsBalance,
        Note             = req.Note ?? $"Admin adjustment by {adminId}",
        CreatedBy        = adminId,
        CreatedAt        = DateTime.UtcNow,
    });

    await db.SaveChangesAsync();
    return Results.Ok(new { NewBalance = acct.PointsBalance, Tier = acct.Tier.ToString() });
})
.RequireAuthorization("AdminOnly");

// ═══════════════════════════════════════════════════════════════════════════
//  Gold Savings Scheme
// ═══════════════════════════════════════════════════════════════════════════

// ── POST /api/gold-scheme  —  enrol in a new scheme ──────────────────────
app.MapPost("/api/gold-scheme", async (
    AuthDbContext db, HttpContext ctx, CreateGoldSchemeRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    if (req.MonthlyAmount <= 0 || req.TenureMonths <= 0)
        return Results.BadRequest(new { error = "MonthlyAmount and TenureMonths must be positive." });

    var scheme = new GoldSavingsScheme
    {
        UserId             = userId,
        SchemeName         = req.SchemeName ?? $"Gold Savings – {req.TenureMonths}M",
        TargetWeightGrams  = req.TargetWeightGrams,
        MonthlyAmount      = req.MonthlyAmount,
        TenureMonths       = req.TenureMonths,
        StartDate          = DateTime.UtcNow,
        Status             = GoldSchemeStatus.Active,
        CreatedAt          = DateTime.UtcNow,
        UpdatedAt          = DateTime.UtcNow,
    };
    db.GoldSavingsSchemes.Add(scheme);
    await db.SaveChangesAsync();
    return Results.Created($"/api/gold-scheme/{scheme.Id}", new { scheme.Id, scheme.SchemeName, scheme.ExpectedEndDate });
})
.RequireAuthorization();

// ── GET /api/gold-scheme  —  list user's schemes ─────────────────────────
app.MapGet("/api/gold-scheme", async (AuthDbContext db, HttpContext ctx) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var schemes = await db.GoldSavingsSchemes
        .Where(s => s.UserId == userId)
        .OrderByDescending(s => s.CreatedAt)
        .Select(s => new
        {
            s.Id, s.SchemeName, s.MonthlyAmount, s.TenureMonths,
            s.StartDate, s.ExpectedEndDate, Status = s.Status.ToString(),
            s.TotalPaid, s.TotalWeightAccumulatedGrams, s.InstalmentsCompleted,
        })
        .ToListAsync();
    return Results.Ok(schemes);
})
.RequireAuthorization();

// ── GET /api/gold-scheme/{id}  —  scheme detail + instalments ────────────
app.MapGet("/api/gold-scheme/{id:guid}", async (
    AuthDbContext db, HttpContext ctx, Guid id) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var scheme = await db.GoldSavingsSchemes
        .Include(s => s.Installments)
        .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);

    if (scheme == null) return Results.NotFound();

    return Results.Ok(new
    {
        scheme.Id, scheme.SchemeName, scheme.MonthlyAmount, scheme.TenureMonths,
        scheme.StartDate, ExpectedEndDate = scheme.ExpectedEndDate,
        Status = scheme.Status.ToString(),
        scheme.TotalPaid, scheme.TotalWeightAccumulatedGrams,
        scheme.InstalmentsCompleted, scheme.RedeemedAt, scheme.RedemptionNote,
        Installments = scheme.Installments
            .OrderBy(i => i.InstallmentNumber)
            .Select(i => new
            {
                i.InstallmentNumber, i.AmountPaid, i.GoldRateAtPayment,
                i.WeightCreditedGrams, i.DueDate, i.PaidAt,
                i.PaymentReference, PaymentMode = i.PaymentMode.ToString(),
            }),
    });
})
.RequireAuthorization();

// ── POST /api/gold-scheme/{id}/pay  —  record instalment payment ─────────
app.MapPost("/api/gold-scheme/{id:guid}/pay", async (
    AuthDbContext db, HttpContext ctx, Guid id, GoldInstallmentPayRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var scheme = await db.GoldSavingsSchemes
        .Include(s => s.Installments)
        .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);

    if (scheme == null) return Results.NotFound();
    if (scheme.Status != GoldSchemeStatus.Active)
        return Results.BadRequest(new { error = $"Scheme is {scheme.Status}, not Active." });
    if (req.GoldRatePerGram <= 0)
        return Results.BadRequest(new { error = "GoldRatePerGram must be positive." });

    var installmentNo  = scheme.InstalmentsCompleted + 1;
    var weightCredited = Math.Round(req.AmountPaid / req.GoldRatePerGram, 4);

    var installment = new GoldInstallment
    {
        SchemeId            = scheme.Id,
        InstallmentNumber   = installmentNo,
        AmountPaid          = req.AmountPaid,
        GoldRateAtPayment   = req.GoldRatePerGram,
        WeightCreditedGrams = weightCredited,
        DueDate             = scheme.StartDate.AddMonths(installmentNo - 1),
        PaidAt              = DateTime.UtcNow,
        PaymentReference    = req.PaymentReference,
        PaymentMode         = req.PaymentMode,
        Note                = req.Note,
    };
    db.GoldInstallments.Add(installment);

    scheme.TotalPaid                    += req.AmountPaid;
    scheme.TotalWeightAccumulatedGrams  += weightCredited;
    scheme.InstalmentsCompleted          = installmentNo;
    scheme.UpdatedAt                     = DateTime.UtcNow;

    if (installmentNo >= scheme.TenureMonths)
        scheme.Status = GoldSchemeStatus.Completed;

    await db.SaveChangesAsync();
    return Results.Ok(new
    {
        InstallmentNumber   = installmentNo,
        WeightCredited      = weightCredited,
        TotalWeight         = scheme.TotalWeightAccumulatedGrams,
        Status              = scheme.Status.ToString(),
    });
})
.RequireAuthorization();

// ── PATCH /api/gold-scheme/{id}/pause | resume | cancel ──────────────────
app.MapPatch("/api/gold-scheme/{id:guid}/status", async (
    AuthDbContext db, HttpContext ctx, Guid id, PatchGoldSchemeStatusRequest req) =>
{
    var userId = Guid.Parse(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var scheme = await db.GoldSavingsSchemes
        .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);

    if (scheme == null) return Results.NotFound();

    var allowed = new[] { GoldSchemeStatus.Paused, GoldSchemeStatus.Cancelled };
    if (!allowed.Contains(req.Status) && req.Status != GoldSchemeStatus.Active)
        return Results.BadRequest(new { error = "Only Active / Paused / Cancelled transitions are user-controllable." });

    scheme.Status    = req.Status;
    scheme.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new { Status = scheme.Status.ToString() });
})
.RequireAuthorization();

/* ---------- SEED ADMIN ---------- */
using (var scope = app.Services.CreateScope())
{
    await UserSeeder.SeedAdminAsync(scope.ServiceProvider);
}

app.Run();

/* ---------- HELPERS ---------- */
bool IsValidEmail(string email)
{
    try { _ = new MailAddress(email); return true; }
    catch { return false; }
}

record LoginRequest(string Email, string Password);

record ForgotPasswordDto(string Email);
record ResetPasswordDto(string Uid, string Token, string NewPassword);

record UpdateExperienceRequest(string Mode);

// MOD-15 request records
record LoyaltyEarnRequest(Guid UserId, Guid OrderId, decimal OrderTotal);
record LoyaltyRedeemRequest(int Points, Guid? OrderId, string? Note);
record LoyaltyAdjustRequest(Guid UserId, int Points, string? Note);

record CreateGoldSchemeRequest(
    string? SchemeName,
    decimal MonthlyAmount,
    int TenureMonths,
    decimal? TargetWeightGrams);

record GoldInstallmentPayRequest(
    decimal AmountPaid,
    decimal GoldRatePerGram,
    string? PaymentReference,
    InstallmentPaymentMode PaymentMode,
    string? Note);

record PatchGoldSchemeStatusRequest(GoldSchemeStatus Status);

record GoogleSignInRequest(string Credential);
