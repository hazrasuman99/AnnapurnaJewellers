using ImageService.IService;
using ImageService.Service;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddScoped<IImageStorage, LocalImageStorage>();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseStaticFiles();

app.MapPost("/api/images", async (
    IFormFile file,
    IImageStorage storage) =>
{
    if (file == null || file.Length == 0)
        return Results.BadRequest("Image file missing");

    var imageUrl = await storage.UploadAsync(file);

    return Results.Ok(new { url = imageUrl });
})
.Accepts(typeof(IFormFile), "multipart/form-data")
.DisableAntiforgery();


app.Run();
