using ImageService.IService;

namespace ImageService.Service
{
    public class S3ImageStorage : IImageStorage
    {
        public Task<string> UploadAsync(IFormFile file)
        {
            throw new NotImplementedException("S3 storage not configured yet");
        }

        public Task DeleteAsync(string imageUrl)
        {
            throw new NotImplementedException();
        }
    }
}
