using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Swagger and Controllers
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddControllers();

// ✅ Add JWT Authentication
builder.Services.AddAuthentication("Bearer")
    .AddJwtBearer("Bearer", options =>
    {
        options.Authority = "http://localhost:5002";
        options.RequireHttpsMetadata = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateAudience = false
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Middleware order matters
app.UseStaticFiles();
app.UseSwagger();
app.UseSwaggerUI();

app.UseAuthentication();  // ✅ JWT auth middleware
app.UseAuthorization();

// Controllers if any
app.MapControllers();

//// ✅ Protected image upload endpoint
//app.MapPost("/api/upload", async (HttpRequest request) =>
//{
//    if (!request.HasFormContentType)
//        return Results.BadRequest("Invalid form content");

//    var form = await request.ReadFormAsync();
//    var file = form.Files.GetFile("image");

//    if (file == null || file.Length == 0)
//        return Results.BadRequest("No image uploaded");

//    var uploads = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot/images");
//    Directory.CreateDirectory(uploads);

//    var fileName = Guid.NewGuid() + Path.GetExtension(file.FileName);
//    var filePath = Path.Combine(uploads, fileName);

//    using var stream = new FileStream(filePath, FileMode.Create);
//    await file.CopyToAsync(stream);

//    var imageUrl = $"/images/{fileName}";
//    return Results.Ok(new { url = imageUrl });
//})
//.RequireAuthorization(policy => policy.RequireRole("Admin")); // ✅ Protect with Admin role

app.Run();
