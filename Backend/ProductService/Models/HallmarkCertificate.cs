namespace ProductService.Models;

/// <summary>
/// MOD-20: BIS Hallmarking certificate attached to a ProductVariant.
///
/// BIS hallmarking is mandatory in India for gold jewellery ≥14K sold by
/// registered jewellers (BIS Hallmarking (Compulsory) Order, 2021).
/// Each hallmarked article carries a unique 6-character alphanumeric HUID
/// (Hallmark Unique Identification) assigned by an AHC (Assaying &
/// Hallmarking Centre).
///
/// One variant can have one active certificate; older certs are retained
/// for audit with Status = Superseded.
/// </summary>
public class HallmarkCertificate
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;

    // ── BIS-mandated fields ───────────────────────────────────────────────

    /// <summary>
    /// 6-character alphanumeric HUID assigned by the AHC.
    /// Example: "AA1234"
    /// </summary>
    public string Huid { get; set; } = string.Empty;

    /// <summary>
    /// Metal purity as hallmarked, e.g. "916" (22K), "750" (18K), "585" (14K).
    /// Stored as a string to handle custom purities.
    /// </summary>
    public string Purity { get; set; } = string.Empty;

    /// <summary>Karat designation, e.g. "22K", "18K", "14K".</summary>
    public string Karat { get; set; } = string.Empty;

    /// <summary>
    /// Name and BIS registration number of the Assaying &amp; Hallmarking Centre.
    /// </summary>
    public string AhcName { get; set; } = string.Empty;
    public string? AhcRegistrationNumber { get; set; }

    /// <summary>Date the article was hallmarked by the AHC.</summary>
    public DateTime HallmarkedDate { get; set; }

    /// <summary>Gross weight of the article as measured by AHC (grams).</summary>
    public decimal GrossWeightGrams { get; set; }

    // ── Certificate document ──────────────────────────────────────────────

    /// <summary>URL of the scanned/uploaded certificate (via ImageService).</summary>
    public string? CertificateUrl { get; set; }

    /// <summary>BIS certificate / job card number issued by the AHC.</summary>
    public string? CertificateNumber { get; set; }

    // ── Workflow status ───────────────────────────────────────────────────

    public HallmarkStatus Status { get; set; } = HallmarkStatus.Pending;

    /// <summary>Admin note on verification.</summary>
    public string? VerificationNote { get; set; }
    public string? VerifiedBy { get; set; }
    public DateTime? VerifiedAt { get; set; }

    // ── Audit ─────────────────────────────────────────────────────────────

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public string CreatedBy { get; set; } = "admin";
}

public enum HallmarkStatus
{
    /// <summary>Certificate uploaded; awaiting admin verification.</summary>
    Pending     = 0,

    /// <summary>Admin has verified the HUID and certificate. Displayed on PDP.</summary>
    Verified    = 1,

    /// <summary>Certificate rejected (mismatch, expired, forged).</summary>
    Rejected    = 2,

    /// <summary>Replaced by a newer certificate for the same variant.</summary>
    Superseded  = 3,
}
