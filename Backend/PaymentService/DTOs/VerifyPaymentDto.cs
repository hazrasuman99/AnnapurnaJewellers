using System.ComponentModel.DataAnnotations;

namespace PaymentService.DTOs;

public class VerifyPaymentDto
{
    [Required]
    public string RazorpayOrderId { get; set; } = default!;

    [Required]
    public string RazorpayPaymentId { get; set; } = default!;

    [Required]
    public string RazorpaySignature { get; set; } = default!;

    [Required]
    public Guid OrderId { get; set; }

    [Required]
    public decimal Amount { get; set; }

    // 👇 THIS is the key fix
    [Required]
    public string PaymentMethod { get; set; } = default!; // "UPI" | "Card" | "NetBanking"
}
