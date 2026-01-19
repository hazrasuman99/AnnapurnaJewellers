using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// JWT Authentication (shared auth service)
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = "http://localhost:5002"; // User/Auth service
        options.RequireHttpsMetadata = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateAudience = false
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Middleware order
app.UseSwagger();
app.UseSwaggerUI();

app.UseAuthentication();
app.UseAuthorization();

// --------------------------------------------------
// IMAGE UPLOAD ENDPOINT (Admin only)
// --------------------------------------------------
app.MapPost("/api/images/upload", async (HttpRequest request) =>
{
    if (!request.HasFormContentType)
        return Results.BadRequest("Form-data required");

    var form = await request.ReadFormAsync();
    var file = form.Files.GetFile("image");

    if (file == null || file.Length == 0)
        return Results.BadRequest("No image uploaded");

    // TEMP LOCAL STORAGE (will be replaced by S3 later)
    var imagesPath = Path.Combine(app.Environment.ContentRootPath, "images");
    Directory.CreateDirectory(imagesPath);

    var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
    var filePath = Path.Combine(imagesPath, fileName);

    using var stream = new FileStream(filePath, FileMode.Create);
    await file.CopyToAsync(stream);

    // URL returned to ProductService
    var imageUrl = $"http://localhost:5004/images/{fileName}";

    return Results.Ok(new
    {
        url = imageUrl
    });
})
.RequireAuthorization(policy => policy.RequireRole("Admin"))
.WithName("UploadImage")
.WithOpenApi();

// --------------------------------------------------
// SERVE IMAGES (TEMP ONLY)
// --------------------------------------------------
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(
        Path.Combine(app.Environment.ContentRootPath, "images")),
    RequestPath = "/images"
});

app.Run();
