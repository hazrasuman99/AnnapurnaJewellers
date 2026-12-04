using Microsoft.Extensions.Caching.Distributed;
using System.Security.Cryptography;
using System.Text.Json;

namespace UserService.Service
{
    public class PasswordResetCacheService
    {
        private readonly IDistributedCache _cache;

        public PasswordResetCacheService(IDistributedCache cache)
        {
            _cache = cache;
        }

        private record ResetTokenEntry(
            string TokenHash,
            DateTime ExpiresAt
        );

        public async Task<string> GenerateAsync(Guid userId)
        {
            var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
            var hash = BCrypt.Net.BCrypt.HashPassword(rawToken);

            var entry = new ResetTokenEntry(
                TokenHash: hash,
                ExpiresAt: DateTime.UtcNow.AddMinutes(15)
            );

            await _cache.SetStringAsync(
                GetKey(userId),
                JsonSerializer.Serialize(entry),
                new DistributedCacheEntryOptions
                {
                    AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15)
                });

            return rawToken;
        }

        public async Task<bool> VerifyAsync(Guid userId, string token)
        {
            var cached = await _cache.GetStringAsync(GetKey(userId));
            if (cached == null) return false;

            var entry = JsonSerializer.Deserialize<ResetTokenEntry>(cached);
            if (entry == null) return false;
            if (DateTime.UtcNow > entry.ExpiresAt) return false;

            if (!BCrypt.Net.BCrypt.Verify(token, entry.TokenHash))
                return false;

            // Do NOT remove the token here — the reset-password endpoint
            // consumes it, so the user can retry the same link once if the
            // page reloads before they submit their new password.
            return true;
        }

        /// <summary>Call after a successful password reset to invalidate the token.</summary>
        public async Task InvalidateAsync(Guid userId)
            => await _cache.RemoveAsync(GetKey(userId));

        private static string GetKey(Guid userId)
            => $"pwd-reset:{userId}";
    }
}
