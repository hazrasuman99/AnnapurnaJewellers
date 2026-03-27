using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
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
            .WithOrigins("http://localhost:5173", "http://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod(); ; // 🔥 THIS WAS MISSING
    });
});


/* ---------- SERVICES ---------- */

// JWT Service
builder.Services.AddScoped<JwtService>();

// Cache (OTP storage)
builder.Services.AddDistributedMemoryCache();

// OTP service
builder.Services.AddHttpClient();

builder.Services.AddScoped<ISMSService, SMSService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<OtpCacheService>();
builder.Services.AddScoped<EmailVerificationCacheService>();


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

app.MapGet("/api/auth/me", (ClaimsPrincipal user) =>
{
    if (!user.Identity?.IsAuthenticated ?? true)
        return Results.Unauthorized();

    return Results.Ok(new
    {
        userId = user.FindFirstValue(ClaimTypes.NameIdentifier),
        email = user.FindFirstValue(ClaimTypes.Email),
        name = user.FindFirstValue(ClaimTypes.Name),
        role = user.FindFirstValue(ClaimTypes.Role)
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
    OtpCacheService otpService
) =>
{
    await otpService.GenerateOtpAsync(req.PhoneNumber);
    return Results.Ok("OTP sent");
})
.DisableAntiforgery();

/* ============================================================
   VERIFY OTP
   ============================================================ */
app.MapPost("/api/auth/verify-otp", async (
    VerifyOtpDto req,
    OtpCacheService otpService,
    JwtService jwtService,
    AuthDbContext db
) =>
{
    var valid = await otpService.VerifyOtpAsync(req.PhoneNumber, req.Otp);
    if (!valid) return Results.BadRequest("Invalid OTP");

    var user = await db.Users.FirstOrDefaultAsync(u => u.PhoneNumber == req.PhoneNumber);

    if (user == null)
    {
        user = new User
        {
            Id = Guid.NewGuid(),
            PhoneNumber = req.PhoneNumber,
            Role = "Customer",
            CreatedAt = DateTime.UtcNow
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
    }

    var token = jwtService.GenerateToken(user);
    return Results.Ok(new { token, role = user.Role });
})
.DisableAntiforgery();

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
        $"http://localhost:5173/verify-email?uid={user.Id}&token={Uri.EscapeDataString(token)}";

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



app.MapGet("/api/site/experience", async (AuthDbContext db) =>
{
    var config = await db.SiteConfig.FirstAsync();
    return Results.Ok(new { mode = config.ExperienceMode });
});

app.MapPut("/api/admin/site/experience",
async (UpdateExperienceRequest req, AuthDbContext db) =>
{
var allowed = new[] { "default", "festive", "occasion", "winter" };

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

record UpdateExperienceRequest(string Mode);
