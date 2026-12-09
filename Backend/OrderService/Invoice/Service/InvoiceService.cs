using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.Invoice.InvoiceModels;
using OrderService.Invoice.InvoiceTemplates;
using OrderService.Invoice.IService;
using OrderService.Invoice.Utils;
using OrderService.Models;
using QuestPDF.Fluent;

namespace OrderService.Invoice.Service;

public class InvoiceService : IInvoiceService
{
    private readonly OrderDbContext _db;

    public InvoiceService(OrderDbContext db)
    {
        _db = db;
    }

    public async Task<byte[]> GenerateInvoicePdfAsync(Guid orderId)
    {
        // ShippingAddress is an owned entity — EF includes it automatically.
        // Do NOT call .Include(o => o.ShippingAddress) for owned entities.
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order == null)
            throw new InvalidOperationException("Order not found");

        var gst = OrderGstBreakdown.From(order);
        const string StoreState = "West Bengal";
        var isInterState = !string.IsNullOrWhiteSpace(order.BillingAddress?.State)
            && !string.Equals(order.BillingAddress.State.Trim(), StoreState, StringComparison.OrdinalIgnoreCase);

        var qrPayload =
            $"GSTIN=19ABCDE1234F1Z5;" +
            $"INV={order.OrderNumber};" +
            $"DATE={order.CreatedAt:yyyy-MM-dd};" +
            $"AMT={order.TotalAmount:N2}";

        var buyerAddressParts = new List<string>();
        if (order.ShippingAddress != null)
        {
            var addr = order.ShippingAddress;
            if (!string.IsNullOrWhiteSpace(addr.AddressLine1)) buyerAddressParts.Add(addr.AddressLine1);
            if (!string.IsNullOrWhiteSpace(addr.AddressLine2)) buyerAddressParts.Add(addr.AddressLine2);
            if (!string.IsNullOrWhiteSpace(addr.City))         buyerAddressParts.Add(addr.City);
            if (!string.IsNullOrWhiteSpace(addr.State))        buyerAddressParts.Add(addr.State);
            if (!string.IsNullOrWhiteSpace(addr.PostalCode))   buyerAddressParts.Add(addr.PostalCode);
        }

        var data = new InvoiceData
        {
            SellerName    = "Annapurna Jewellers",
            SellerGst     = "19ABCDE1234F1Z5",
            SellerAddress = "Domjur, Howrah – 711405, West Bengal\nPhone: +91 98765 43210",

            Logo = BrandAssets.Logo,  // may be null; template renders gracefully without it

            FooterText =
                "Annapurna Jewellers | Domjur, Howrah – 711405, West Bengal\n" +
                "GSTIN: 19ABCDE1234F1Z5 | Phone: +91 98765 43210\n" +
                "Goods once sold will not be taken back or exchanged unless defective.",

            InvoiceNumber = order.OrderNumber,
            InvoiceDate   = order.CreatedAt,

            BuyerName    = order.ShippingAddress?.RecipientName ?? "Customer",
            BuyerAddress = buyerAddressParts.Count > 0
                ? string.Join(", ", buyerAddressParts)
                : "Address not available",
            BuyerPhone   = order.ShippingAddress?.RecipientPhone ?? "",

            SubTotal    = order.SubTotal,
            GstMetal     = gst.GstMetal,
            GstMaking    = gst.GstMaking,
            IsInterState = isInterState,
            TotalAmount = order.TotalAmount,

            AmountInWords = IndianCurrencyConverter.ToWords(order.TotalAmount),
            QrImage       = QrCodeGenerator.GeneratePng(qrPayload),

            Items = order.Items.Select(i =>
            {
                var lines = new List<string>
                {
                    $"{i.ProductName} (Qty: {i.Quantity})",
                    $"HSN: {i.HsnCode}  |  Metal: {i.MetalType ?? "Gold"} · {i.MetalWeight:N3} g @ ₹{i.MetalRate:N0}/g"
                };

                if (i.DiamondCarat.HasValue && i.DiamondRatePerCarat.HasValue)
                {
                    var quality = string.IsNullOrWhiteSpace(i.DiamondQuality) ? "" : $" ({i.DiamondQuality})";
                    lines.Add($"Diamond{quality}: {i.DiamondCarat:N2} ct @ ₹{i.DiamondRatePerCarat:N0}/ct");
                }

                lines.Add($"Making Charges (SAC {i.SacCode}): ₹{i.MakingCharge:N2}");

                return new InvoiceItem
                {
                    Description = string.Join("\n", lines),
                    Amount      = i.ItemTotal
                };
            }).ToList()
        };

        return await Task.Run(() =>
        {
            var doc = new GstInvoiceTemplate(data);
            return doc.GeneratePdf();
        });
    }
}
