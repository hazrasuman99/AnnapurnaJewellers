using UserService.IService;

namespace UserService.Service
{
    public class SMSService : ISMSService
    {
        private readonly HttpClient _http;
        private readonly IConfiguration _config;
        private readonly ILogger<SMSService> _logger;

        public SMSService(
            HttpClient http,
            IConfiguration config,
            ILogger<SMSService> logger)
        {
            _http = http;
            _config = config;
            _logger = logger;
        }

        public async Task SendOTPAsync(string phone, string otp)
        {
            var apiKey = _config["TwoFactor:ApiKey"];
            var template = _config["TwoFactor:TemplateName"];

            if (string.IsNullOrWhiteSpace(apiKey))
                throw new InvalidOperationException("2Factor API key missing");

            var url =
                $"https://2factor.in/API/V1/{apiKey}/SMS/{phone}/{otp}/{template}";

            try
            {
                var res = await _http.GetAsync(url);

                if (!res.IsSuccessStatusCode)
                {
                    _logger.LogError(
                        "OTP SMS failed for phone {Phone}. Status: {StatusCode}",
                        MaskPhone(phone),
                        res.StatusCode);

                    throw new Exception("Failed to send OTP");
                }

                _logger.LogInformation(
                    "OTP sent successfully to {Phone}",
                    MaskPhone(phone));
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "OTP SMS exception for phone {Phone}",
                    MaskPhone(phone));

                throw;
            }
        }

        private static string MaskPhone(string phone)
            => phone.Length < 4
                ? "***"
                : $"******{phone[^4..]}";
    }
}
