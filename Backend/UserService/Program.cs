using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using UserService.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173") // ✅ Your React app
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});


builder.Services.AddAuthentication("Bearer")
    .AddJwtBearer("Bearer", options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)
            )
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddAuthorization();
builder.Services.AddDbContext<AuthDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddControllers();
var app = builder.Build();

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.UseSwagger();
app.UseSwaggerUI();




//app.MapPost("/api/auth/login", ([FromBody] LoginModel login) =>
//{
//    if (login.Email == "admin" && login.Password == "password")
//    {
//        var claims = new[]
//        {
//            new Claim(ClaimTypes.Email, login.Email),
//            new Claim(ClaimTypes.Role, "Admin")
//        };
//        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("SuperSecretKey_1234567890123456789012"));
//        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

//        var token = new JwtSecurityToken(
//            issuer: "AnnapurnaJewellers",
//            audience: "AnnapurnaUsers",
//            claims: claims,
//            expires: DateTime.Now.AddHours(1),
//            signingCredentials: creds
//        );

//        var tokenString = new JwtSecurityTokenHandler().WriteToken(token);
//        return Results.Ok(new { token = tokenString });
//    }

//    return Results.Unauthorized();
//});


using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    await UserSeeder.SeedAdminAsync(services);
}

app.Run();


record LoginModel(string Email, string Password);
