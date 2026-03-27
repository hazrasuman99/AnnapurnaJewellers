using Razorpay.Api;
using System.Security.Cryptography;
using System.Text;

namespace PaymentService.Services;

public class RazorpayService
{
    private readonly RazorpayClient _client;
    private readonly string _keySecret;

    public RazorpayService(IConfiguration config)
    {
        var keyId = config["Razorpay:KeyId"]!;
        _keySecret = config["Razorpay:KeySecret"]!;
        _client = new RazorpayClient(keyId, _keySecret);
    }

    public Order CreateOrder(decimal amount)
    {
        var options = new Dictionary<string, object>
        {
            { "amount", amount * 100 }, // paise
            { "currency", "INR" },
            { "payment_capture", 1 }
        };

        return _client.Order.Create(options);
    }

    public bool VerifySignature(string orderId, string paymentId, string signature)
    {
        var payload = $"{orderId}|{paymentId}";
        var secret = Encoding.UTF8.GetBytes(_keySecret);
        var payloadBytes = Encoding.UTF8.GetBytes(payload);

        using var hmac = new HMACSHA256(secret);
        var hash = hmac.ComputeHash(payloadBytes);
        var expected = BitConverter.ToString(hash).Replace("-", "").ToLower();

        return expected == signature;
    }
}
