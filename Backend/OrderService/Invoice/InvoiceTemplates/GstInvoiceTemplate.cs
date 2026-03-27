using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using OrderService.Invoice.InvoiceModels;

namespace OrderService.Invoice.InvoiceTemplates;

public class GstInvoiceTemplate : IDocument
{
    private readonly InvoiceData _data;

    public GstInvoiceTemplate(InvoiceData data)
    {
        _data = data;
    }

    public DocumentMetadata GetMetadata() => DocumentMetadata.Default;

    public void Compose(IDocumentContainer container)
    {
        container.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(40);

            // =======================
            // HEADER (Letterhead)
            // =======================
            page.Header().Row(row =>
            {
                if (_data.Logo != null)
                {
                    row.ConstantItem(100)
                        .Height(50)
                        .AlignMiddle()
                        .Image(_data.Logo);
                }

                row.RelativeItem().Column(col =>
                {
                    col.Item()
                        .Text(_data.SellerName)
                        .Bold()
                        .FontSize(18);

                    col.Item()
                        .Text(_data.SellerAddress)
                        .FontSize(10);

                    col.Item()
                        .Text($"GSTIN: {_data.SellerGst}")
                        .FontSize(10);
                });
            });

            // =======================
            // FOOTER (Legal + Page)
            // =======================
            page.Footer().Column(col =>
            {
                col.Item().LineHorizontal(0.5f);

                col.Item().PaddingTop(5)
                    .AlignCenter()
                    .Text(_data.FooterText)
                    .FontSize(9);

                col.Item().PaddingTop(3)
                    .AlignCenter()
                    .Text(text =>
                    {
                        text.DefaultTextStyle(x => x.FontSize(9));

                        text.Span("Page ");
                        text.CurrentPageNumber();
                        text.Span(" of ");
                        text.TotalPages();
                    });

            });

            // =======================
            // CONTENT (Invoice Body)
            // =======================
            page.Content().PaddingVertical(10).Column(col =>
            {
                // ---------- Invoice Meta ----------
                col.Item().PaddingTop(10)
                    .Text($"Invoice #: {_data.InvoiceNumber}");

                col.Item()
                    .Text($"Date: {_data.InvoiceDate:dd MMM yyyy}");

                // ---------- Buyer ----------
                col.Item().PaddingTop(10).Text("Bill To").Bold();
                col.Item().Text(_data.BuyerName);
                col.Item().Text(_data.BuyerAddress);

                // ---------- Items ----------
                col.Item().PaddingTop(20).Table(table =>
                {
                    table.ColumnsDefinition(c =>
                    {
                        c.RelativeColumn();
                        c.ConstantColumn(120);
                    });

                    table.Header(h =>
                    {
                        h.Cell().Text("Item Description").Bold();
                        h.Cell().AlignRight().Text("Amount").Bold();
                    });

                    foreach (var item in _data.Items)
                    {
                        table.Cell().Text(item.Description);
                        table.Cell()
                            .AlignRight()
                            .Text($"₹{item.Amount:N2}");
                    }
                });

                // ---------- Totals ----------
                col.Item().PaddingTop(10).LineHorizontal(1);

                col.Item().AlignRight()
                    .Text($"Subtotal: ₹{_data.SubTotal:N2}");

                col.Item().AlignRight()
                    .Text($"CGST @ 1.5%: ₹{_data.CgstAmount:N2}");

                col.Item().AlignRight()
                    .Text($"SGST @ 1.5%: ₹{_data.SgstAmount:N2}");

                col.Item().PaddingTop(5).LineHorizontal(1);

                col.Item().AlignRight()
                    .Text($"Total: ₹{_data.TotalAmount:N2}")
                    .Bold()
                    .FontSize(14);

                // ---------- Amount in Words ----------
                col.Item().PaddingTop(10)
                    .Text($"Amount in Words: {_data.AmountInWords}")
                    .Italic();

                // ---------- QR Code ----------
                if (_data.QrImage != null)
                {
                    col.Item().PaddingTop(15)
                        .AlignRight()
                        .Width(120)
                        .Image(_data.QrImage);
                }

                // ---------- Declaration ----------
                col.Item().PaddingTop(15)
                    .AlignCenter()
                    .Text("This is a computer generated invoice")
                    .FontSize(10)
                    .Italic();
            });
        });
    }
}
