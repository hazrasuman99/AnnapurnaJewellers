using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.Data.Enums;
using OrderService.Models;

namespace OrderService.BackgroundJobs
{
   public class PaymentExpiryWorker : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<PaymentExpiryWorker> _logger;

        private const string SYSTEM_ACTOR = "SYSTEM";

        public PaymentExpiryWorker(
            IServiceScopeFactory scopeFactory,
            ILogger<PaymentExpiryWorker> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("PaymentExpiryWorker started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<OrderDbContext>();

                    var now = DateTime.UtcNow;

                    var expiredOrders = await db.Orders
                        .Where(o =>
                            o.Status == OrderStatus.PaymentPending &&
                            o.PaymentExpiresAt != null &&
                            o.PaymentExpiresAt < DateTime.UtcNow &&
                            !o.IsPaymentExpired)
                        .ToListAsync(stoppingToken);

                    foreach (var order in expiredOrders)
                    {
                        order.Status = OrderStatus.PaymentFailed;
                        order.IsPaymentExpired = true;

                        // 🧠 SYSTEM ADMIN NOTE
                        db.OrderAdminNotes.Add(new OrderAdminNote
                        {
                            Id = Guid.NewGuid(),
                            OrderId = order.Id,
                            Note = "Payment expired automatically",
                            CreatedBy = "SYSTEM",
                            CreatedAt = DateTime.UtcNow
                        });
                    }

                    await db.SaveChangesAsync(stoppingToken);


                    _logger.LogInformation(
                        "Auto-expired {Count} payment(s)",
                        expiredOrders.Count);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Payment expiry job failed");
                }

                // ⏱ Run every minute
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
            }
        }
    }


}
