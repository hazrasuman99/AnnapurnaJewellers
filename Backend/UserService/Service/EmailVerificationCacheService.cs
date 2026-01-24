using Microsoft.Extensions.Caching.Distributed;
using System.Security.Cryptography;
using System.Text.Json;


namespace UserService.Service
{
    public class EmailVerificationCacheService
    {
        private readonly IDistributedCache _cache;

        public EmailVerificationCacheService(IDistributedCache cache)
        {
            _cache = cache;
        }

        private record EmailTokenEntry(
            string TokenHash,
            DateTime ExpiresAt
        );

        public async Task<string> GenerateAsync(Guid userId)
        {
            var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
            var hash = BCrypt.Net.BCrypt.HashPassword(rawToken);

            var entry = new EmailTokenEntry(
                TokenHash: hash,
                ExpiresAt: DateTime.UtcNow.AddMinutes(30)
            );

            await _cache.SetStringAsync(
                GetKey(userId),
                JsonSerializer.Serialize(entry),
                new DistributedCacheEntryOptions
                {
                    AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30)
                });

            return rawToken;
        }

        public async Task<bool> VerifyAsync(Guid userId, string token)
        {
            var cached = await _cache.GetStringAsync(GetKey(userId));
            if (cached == null) return false;

            var entry = JsonSerializer.Deserialize<EmailTokenEntry>(cached);
            if (entry == null) return false;
            if (DateTime.UtcNow > entry.ExpiresAt) return false;

            if (!BCrypt.Net.BCrypt.Verify(token, entry.TokenHash))
                return false;

            await _cache.RemoveAsync(GetKey(userId));
            return true;
        }

        private static string GetKey(Guid userId)
            => $"email-verify:{userId}";
    }
}
