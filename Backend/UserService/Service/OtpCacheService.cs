using Microsoft.Extensions.Caching.Distributed;
using System.Security.Cryptography;
using System.Text;
using UserService.IService;

namespace UserService.Service
{
    public class OtpCacheService
    {
        private readonly IDistributedCache _cache;
        private readonly ISMSService _smsService;
        public OtpCacheService(IDistributedCache cache, ISMSService smsService)
        {
            _cache = cache;
            _smsService = smsService;
        }

        // 🔒 Internal OTP structure (NOT a DB model)
        private record OtpCacheEntry(
            string CodeHash,
            DateTime ExpiresAt,
            int Attempts
        );

        /* ----------------------------------------------------
           GENERATE OTP
           ---------------------------------------------------- */
        public async Task GenerateOtpAsync(string phone)
        {
            var otp = RandomNumberGenerator.GetInt32(100000, 999999).ToString();

            // 🔐 Hash OTP before storing
            var hash = BCrypt.Net.BCrypt.HashPassword(otp);

            var entry = new OtpCacheEntry(
                CodeHash: hash,
                ExpiresAt: DateTime.UtcNow.AddMinutes(5),
                Attempts: 0
            );

            var serialized = System.Text.Json.JsonSerializer.Serialize(entry);

            await _cache.SetStringAsync(
                GetCacheKey(phone),
                serialized,
                new DistributedCacheEntryOptions
                {
                    AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)
                });

            // 📩 SEND OTP HERE (SMS provider later)
            Console.WriteLine($"OTP for {phone}: {otp}");
        }

        /* ----------------------------------------------------
           VERIFY OTP
           ---------------------------------------------------- */
        public async Task<bool> VerifyOtpAsync(string phone, string otp)
        {
            var cached = await _cache.GetStringAsync(GetCacheKey(phone));
            if (cached == null) return false;

            var entry = System.Text.Json.JsonSerializer.Deserialize<OtpCacheEntry>(cached);
            if (entry == null) return false;

            if (DateTime.UtcNow > entry.ExpiresAt) return false;
            if (entry.Attempts >= 5) return false;

            if (!BCrypt.Net.BCrypt.Verify(otp, entry.CodeHash))
            {
                // ❌ Wrong OTP → increment attempts
                var updated = entry with { Attempts = entry.Attempts + 1 };
                await _cache.SetStringAsync(GetCacheKey(phone),
                    System.Text.Json.JsonSerializer.Serialize(updated));
                return false;
            }

            // ✅ Correct OTP → remove immediately
            await _cache.RemoveAsync(GetCacheKey(phone));
            return true;
        }

        private static string GetCacheKey(string phone)
            => $"otp:{phone}";
    }
}
