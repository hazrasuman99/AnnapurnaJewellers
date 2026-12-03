using Microsoft.EntityFrameworkCore;
using NotificationService.Data;
using NotificationService.DTOs;
using NotificationService.Services;

namespace NotificationService.BackgroundJobs;

/// <summary>
/// PRD FR-25-20: Background worker that retries failed notifications.
///
/// Schedule (exponential backoff from initial send time):
///   Attempt 1 (immediate — in dispatcher)
///   Attempt 2 → NextRetryAt = CreatedAt + 5 min
///   Attempt 3 → NextRetryAt = CreatedAt + 30 min
///   (no more retries after 3 attempts)
///
/// This worker polls every 60 seconds for Failed rows whose NextRetryAt ≤ now.
/// </summary>
public class NotificationRetryWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<NotificationRetryWorker> log)
    : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(60);

    // Backoff schedule: attempt index → delay from first CreatedAt
    private static readonly TimeSpan[] Backoffs = new[]
    {
        TimeSpan.FromMinutes(5),    // after 1st failure → retry in 5 min
        TimeSpan.FromMinutes(30),   // after 2nd failure → retry in 30 min
        TimeSpan.FromHours(2)       // sentinel — no retry scheduled after 3rd
    };

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        log.LogInformation("[RetryWorker] Started");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessDueRetriesAsync(stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                log.LogError(ex, "[RetryWorker] Unhandled error in poll cycle");
            }

            await Task.Delay(PollInterval, stoppingToken);
        }

        log.LogInformation("[RetryWorker] Stopped");
    }

    private async Task ProcessDueRetriesAsync(CancellationToken ct)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db         = scope.ServiceProvider.GetRequiredService<NotificationDbContext>();
        var dispatcher = scope.ServiceProvider.GetRequiredService<NotificationDispatcher>();

        var now = DateTime.UtcNow;

        // Find Failed notifications whose retry window has arrived (max 2 previous attempts,
        // because the 3rd attempt has no NextRetryAt scheduled)
        var due = await db.NotificationLogs
            .Where(n => n.Status == "Failed"
                     && n.NextRetryAt != null
                     && n.NextRetryAt <= now
                     && n.AttemptCount < 3)
            .OrderBy(n => n.NextRetryAt)
            .Take(50)   // process in batches to avoid memory spikes
            .ToListAsync(ct);

        if (due.Count == 0) return;

        log.LogInformation("[RetryWorker] Processing {Count} due retries", due.Count);

        foreach (var failed in due)
        {
            // Reconstruct a minimal SendNotificationRequest for re-dispatch
            var req = new SendNotificationRequest
            {
                EventType      = failed.EventType,
                OrderId        = failed.OrderId,
                UserId         = failed.UserId,
                RecipientEmail = failed.Channel == "Email" ? failed.Recipient : "",
                RecipientName  = "Customer",   // name not stored in log; acceptable for retry
                RecipientPhone = failed.Channel == "WhatsApp" ? failed.Recipient : null,
                Payload        = new Dictionary<string, string>()
                // Note: payload not stored in log — retry sends generic template params.
                // For richer retry, store payload JSON on NotificationLog (future improvement).
            };

            try
            {
                // Mark as being retried (clear NextRetryAt so it won't be picked up again)
                failed.NextRetryAt = null;
                await db.SaveChangesAsync(ct);

                await dispatcher.DispatchAsync(req);

                log.LogInformation("[RetryWorker] Retry succeeded: {Id} ({Event} via {Channel})",
                    failed.Id, failed.EventType, failed.Channel);
            }
            catch (Exception ex)
            {
                log.LogWarning(ex, "[RetryWorker] Retry failed: {Id} (attempt {Attempt})",
                    failed.Id, failed.AttemptCount + 1);

                // Schedule next retry if attempts remain
                var nextAttempt = failed.AttemptCount; // 0-based index into Backoffs
                if (nextAttempt < Backoffs.Length - 1)
                {
                    failed.NextRetryAt   = failed.CreatedAt + Backoffs[nextAttempt];
                    failed.AttemptCount += 1;
                    await db.SaveChangesAsync(ct);
                }
                else
                {
                    // Max retries reached — mark permanently failed
                    failed.Status        = "Failed";
                    failed.NextRetryAt   = null;
                    failed.AttemptCount += 1;
                    await db.SaveChangesAsync(ct);

                    log.LogError("[RetryWorker] Max retries exhausted: {Id} ({Event} via {Channel})",
                        failed.Id, failed.EventType, failed.Channel);
                }
            }
        }
    }

    /// <summary>
    /// Called by the dispatcher to schedule the first retry after a failure.
    /// </summary>
    public static DateTime ScheduleFirstRetry(DateTime createdAt)
        => createdAt + Backoffs[0];

    public static DateTime ScheduleSecondRetry(DateTime createdAt)
        => createdAt + Backoffs[1];
}
