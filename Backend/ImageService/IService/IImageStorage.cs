namespace ImageService.IService
{
    public interface IImageStorage
    {
        Task<string> UploadAsync(IFormFile file);
        Task DeleteAsync(string imageUrl);
    }
}
