namespace UserService.IService
{
    public interface ISMSService
    {
        Task SendOTPAsync(string phone, string otp);
    }
}
