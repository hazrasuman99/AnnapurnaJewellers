using ImageService.IService;

namespace ImageService.Service
{
    public class LocalImageStorage : IImageStorage
    {
        private readonly string _imageRoot = Path.Combine(
            Directory.GetCurrentDirectory(),
            "images");

        public LocalImageStorage()
        {
            if (!Directory.Exists(_imageRoot))
                Directory.CreateDirectory(_imageRoot);
        }

        public async Task<string> UploadAsync(IFormFile file)
        {
            var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var filePath = Path.Combine(_imageRoot, fileName);

            using var stream = new FileStream(filePath, FileMode.Create);
            await file.CopyToAsync(stream);

            return $"http://localhost:6003/images/{fileName}";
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
