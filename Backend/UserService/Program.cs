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

internal class Program
{
    private static async Task Main(string[] args)
    {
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
            var fname = user;
            return Results.Ok(new
            {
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
    }
}

record LoginRequest(string Email, string Password);

record UpdateExperienceRequest(string Mode);
