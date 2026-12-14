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
        private readonly IConfiguration _config;
        public OtpCacheService(IDistributedCache cache, ISMSService smsService, IConfiguration config)
        {
            _cache = cache;
            _smsService = smsService;
            _config = config;
        }

        // 🔒 Internal OTP structure (NOT a DB model)
        private record OtpCacheEntry(
            string CodeHash,
            DateTime ExpiresAt,
            int Attempts
        );

        public enum SendResult { Sent, TooSoon, DailyLimit, NotConfigured, Failed }

        /// <summary>"+91 98300-11111", "919830011111" → "9830011111"; null if it isn't an Indian mobile number.</summary>
        public static string? NormalizePhone(string? raw)
        {
            var d = new string((raw ?? "").Where(char.IsDigit).ToArray());
            if (d.Length == 12 && d.StartsWith("91")) d = d[2..];
            if (d.Length == 11 && d.StartsWith("0")) d = d[1..];
            return d.Length == 10 && "6789".Contains(d[0]) ? d : null;
        }

        /* ----------------------------------------------------
           GENERATE + SEND OTP
           - one code per number every 30 s, at most 5 a day (each SMS costs money)
           - sent by SMS (2Factor) when TwoFactor:ApiKey is set; without it the code is only
             written to the server log, and only while running in Development
           ---------------------------------------------------- */
        public async Task<SendResult> GenerateOtpAsync(string phone, bool isDevelopment)
        {
            // On a developer machine, real SMS go out only if TwoFactor:SendInDevelopment is true
            var smsConfigured = !string.IsNullOrWhiteSpace(_config["TwoFactor:ApiKey"])
                && (!isDevelopment || _config.GetValue<bool>("TwoFactor:SendInDevelopment"));
            if (!smsConfigured && !isDevelopment) return SendResult.NotConfigured;

            var coolKey = $"otp-cool:{phone}";
            if (await _cache.GetStringAsync(coolKey) != null) return SendResult.TooSoon;

            var dayKey = $"otp-day:{phone}:{DateTime.UtcNow:yyyyMMdd}";
            var sentToday = int.TryParse(await _cache.GetStringAsync(dayKey), out var n) ? n : 0;
            if (sentToday >= 5) return SendResult.DailyLimit;

            var otp = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();

            if (smsConfigured)
            {
                try { await _smsService.SendOTPAsync(phone, otp); }
                catch { return SendResult.Failed; }
            }
            else
            {
                Console.WriteLine($"[DEV ONLY] OTP for {phone}: {otp}");
            }

            var entry = new OtpCacheEntry(
                CodeHash: BCrypt.Net.BCrypt.HashPassword(otp),
                ExpiresAt: DateTime.UtcNow.AddMinutes(5),
                Attempts: 0);
            await _cache.SetStringAsync(GetCacheKey(phone), System.Text.Json.JsonSerializer.Serialize(entry),
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5) });
            await _cache.SetStringAsync(coolKey, "1",
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(30) });
            await _cache.SetStringAsync(dayKey, (sentToday + 1).ToString(),
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromDays(1) });
            return SendResult.Sent;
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
                    System.Text.Json.JsonSerializer.Serialize(updated),
                    new DistributedCacheEntryOptions { AbsoluteExpiration = entry.ExpiresAt });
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
