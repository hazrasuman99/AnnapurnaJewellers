namespace OrderService.Models;

/// <summary>
/// PRD MOD-10 FR-10-04: ANJ-YYYY-NNNNN order number generation.
/// One row per year — counter resets at year boundary.
/// Incremented with SELECT … FOR UPDATE to prevent duplicate numbers.
/// </summary>
public class OrderSequenceNumber
{
    /// <summary>The calendar year this row tracks (e.g. 2026).</summary>
    public int Year { get; set; }

    /// <summary>Last sequence number issued this year. Starts at 0.</summary>
    public int LastSequence { get; set; }
}
