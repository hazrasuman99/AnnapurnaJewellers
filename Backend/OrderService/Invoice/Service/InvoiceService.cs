using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.Invoice.InvoiceModels;
using OrderService.Invoice.InvoiceTemplates;
using OrderService.Invoice.IService;
using OrderService.Invoice.Utils;
using QuestPDF.Fluent;

namespace OrderService.Invoice.Service;

public class InvoiceService : IInvoiceService
{
    private readonly OrderDbContext _db;

    public InvoiceService(OrderDbContext db)
    {
        _db = db;
    }

    public byte[] GenerateInvoicePdf(Guid orderId)
    {
        var order = _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.ShippingAddress)
            .FirstOrDefault(o => o.Id == orderId);

        if (order == null)
            throw new Exception("Order not found");

        var cgst = Math.Round(order.TaxAmount / 2, 2);
        var sgst = order.TaxAmount - cgst;

        var qrPayload =
            $"GSTIN=19ABCDE1234F1Z5;" +
            $"INV={order.OrderNumber};" +
            $"DATE={order.CreatedAt:yyyy-MM-dd};" +
            $"AMT={order.TotalAmount:N2}";

        var data = new InvoiceData
        {
            SellerName = "Annapurna Jewellers",
            SellerGst = "19ABCDE1234F1Z5",
            SellerAddress = "Kolkata, West Bengal, India",

            Logo = BrandAssets.Logo,
            FooterText =
                "Annapurna Jewellers Pvt. Ltd.\n" +
                "Registered Office: Kolkata, West Bengal\n" +
                "Goods once sold will not be taken back or exchanged.",

            InvoiceNumber = order.OrderNumber,
            InvoiceDate = order.CreatedAt,

            BuyerName = order.ShippingAddress?.RecipientName ?? "Customer",
            BuyerAddress = order.ShippingAddress == null
                ? "Address not available"
                : $"{order.ShippingAddress.AddressLine1}, " +
                  $"{order.ShippingAddress.City}, " +
                  $"{order.ShippingAddress.State} - " +
                  $"{order.ShippingAddress.PostalCode}",

            SubTotal = order.SubTotal,
            CgstAmount = cgst,
            SgstAmount = sgst,
            TotalAmount = order.TotalAmount,

            AmountInWords = IndianCurrencyConverter.ToWords(order.TotalAmount),
            QrImage = QrCodeGenerator.GeneratePng(qrPayload),

            Items = order.Items.Select(i =>
            {
                var lines = new List<string>
                {
                    $"{i.ProductName} × {i.Quantity}",
                    $"HSN: {i.HsnCode}",
                    $"Gold: {i.MetalWeight:N2} g × ₹{i.MetalRate:N0} / g"
                };

                if (i.DiamondCarat.HasValue && i.DiamondRatePerCarat.HasValue)
                {
                    lines.Add($"Diamond ({i.DiamondQuality})");
                    lines.Add($"{i.DiamondCarat:N2} ct × ₹{i.DiamondRatePerCarat:N0} / ct");
                }

                lines.Add($"Making Charges (SAC {i.SacCode}): ₹{i.MakingCharge:N2}");

                return new InvoiceItem
                {
                    Description = string.Join("\n", lines),
                    Amount = i.ItemTotal
                };
            }).ToList()
        };

        var doc = new GstInvoiceTemplate(data);
        return doc.GeneratePdf();
    }
}
