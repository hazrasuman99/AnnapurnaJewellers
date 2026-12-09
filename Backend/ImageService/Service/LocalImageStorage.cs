using ImageService.IService;

namespace ImageService.Service
{
    public class LocalImageStorage : IImageStorage
    {
        /// <summary>Folder the uploaded files live in; served at /images by Program.cs.</summary>
        public static readonly string ImageRoot = Path.Combine(
            Directory.GetCurrentDirectory(),
            "images");

        private readonly string _imageRoot = ImageRoot;

        // Public base URL for image links. Empty = relative "/images/…" (served via gateway / Vite proxy), so it works from any device.
        private readonly string _publicBaseUrl;

        public LocalImageStorage(IConfiguration config)
        {
            _publicBaseUrl = (config["Images:PublicBaseUrl"] ?? "").TrimEnd('/');

            if (!Directory.Exists(_imageRoot))
                Directory.CreateDirectory(_imageRoot);
        }

        public async Task<string> UploadAsync(IFormFile file)
        {
            var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var filePath = Path.Combine(_imageRoot, fileName);

            using var stream = new FileStream(filePath, FileMode.Create);
            await file.CopyToAsync(stream);

            return $"{_publicBaseUrl}/images/{fileName}";
        }

        public Task DeleteAsync(string imageUrl)
        {
            var fileName = Path.GetFileName(imageUrl);
            var filePath = Path.Combine(_imageRoot, fileName);

            if (File.Exists(filePath))
                File.Delete(filePath);

            return Task.CompletedTask;
        }
    }
}
