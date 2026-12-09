using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using OrderService.Invoice.InvoiceModels;

namespace OrderService.Invoice.InvoiceTemplates;

public class GstInvoiceTemplate : IDocument
{
    private readonly InvoiceData _data;

    // Brand colours (saffron-gold palette matching the shop theme)
    private static readonly string AccentHex = "#B8860B"; // dark goldenrod

    public GstInvoiceTemplate(InvoiceData data)
    {
        _data = data;
    }

    public DocumentMetadata GetMetadata() => new()
    {
        Title = $"Invoice {_data.InvoiceNumber}",
        Author = _data.SellerName,
        Subject = "GST Tax Invoice",
        Producer = "Annapurna Jewellers Billing System"
    };

    public void Compose(IDocumentContainer container)
    {
        container.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(36);
            page.DefaultTextStyle(x => x.FontFamily("Arial").FontSize(10));

            // ── HEADER ──────────────────────────────────────────────────────────
            page.Header().Column(col =>
            {
                col.Item().Row(row =>
                {
                    // Logo (optional)
                    if (_data.Logo != null)
                    {
                        row.ConstantItem(90).Height(50).AlignMiddle().Image(_data.Logo);
                        row.ConstantItem(12); // spacer
                    }

                    row.RelativeItem().Column(c =>
                    {
                        c.Item().Text(_data.SellerName)
                            .Bold().FontSize(20);

                        foreach (var line in _data.SellerAddress.Split('\n'))
                            c.Item().Text(line).FontSize(9);

                        c.Item().Text($"GSTIN: {_data.SellerGst}")
                            .Bold().FontSize(9);
                    });

                    // "TAX INVOICE" badge
                    row.ConstantItem(110).AlignRight().Column(c =>
                    {
                        c.Item().Border(1).BorderColor(AccentHex)
                            .Padding(6)
                            .AlignCenter()
                            .Text("TAX INVOICE")
                            .Bold().FontSize(13);
                    });
                });

                col.Item().PaddingTop(6).LineHorizontal(2).LineColor(AccentHex);
            });

            // ── FOOTER ──────────────────────────────────────────────────────────
            page.Footer().Column(col =>
            {
                col.Item().LineHorizontal(0.5f);
                col.Item().PaddingTop(4).AlignCenter()
                    .Text(_data.FooterText)
                    .FontSize(8).Italic();
                col.Item().PaddingTop(2).AlignCenter()
                    .Text(text =>
                    {
                        text.DefaultTextStyle(x => x.FontSize(8));
                        text.Span("Page ");
                        text.CurrentPageNumber();
                        text.Span(" of ");
                        text.TotalPages();
                    });
            });

            // ── CONTENT ─────────────────────────────────────────────────────────
            page.Content().PaddingVertical(8).Column(col =>
            {
                // ── Invoice meta + Bill-to (two columns) ──
                col.Item().PaddingTop(8).Row(row =>
                {
                    // Bill To
                    row.RelativeItem().Column(c =>
                    {
                        c.Item().Text("Bill To").Bold().FontSize(10);
                        c.Item().Text(_data.BuyerName).Bold();
                        c.Item().Text(_data.BuyerAddress).FontSize(9);
                        if (!string.IsNullOrWhiteSpace(_data.BuyerPhone))
                            c.Item().Text($"Ph: {_data.BuyerPhone}").FontSize(9);
                    });

                    // Invoice details (right-aligned)
                    row.ConstantItem(180).Column(c =>
                    {
                        void MetaRow(string label, string value)
                        {
                            c.Item().Row(r =>
                            {
                                r.RelativeItem().AlignRight()
                                    .Text(label).Bold().FontSize(9);
                                r.ConstantItem(8);
                                r.ConstantItem(100).AlignRight()
                                    .Text(value).FontSize(9);
                            });
                        }
                        MetaRow("Invoice #:", _data.InvoiceNumber);
                        MetaRow("Date:", _data.InvoiceDate.ToString("dd MMM yyyy"));
                    });
                });

                col.Item().PaddingTop(10).LineHorizontal(0.5f);

                // ── Items table ──────────────────────────────────────────────────
                col.Item().PaddingTop(8).Table(table =>
                {
                    table.ColumnsDefinition(c =>
                    {
                        c.ConstantColumn(28);    // S.No.
                        c.RelativeColumn();      // Description
                        c.ConstantColumn(110);   // Amount
                    });

                    // Header
                    static IContainer HeaderCell(IContainer cell) =>
                        cell.Background("#F5F0E8").BorderBottom(1).BorderColor("#B8860B")
                            .Padding(5);

                    table.Header(h =>
                    {
                        h.Cell().Element(HeaderCell).AlignCenter().Text("#").Bold();
                        h.Cell().Element(HeaderCell).Text("Item Description").Bold();
                        h.Cell().Element(HeaderCell).AlignRight().Text("Amount (₹)").Bold();
                    });

                    static IContainer BodyCell(IContainer cell) =>
                        cell.BorderBottom(1).BorderColor("#EEEEEE").Padding(5);

                    var idx = 1;
                    foreach (var item in _data.Items)
                    {
                        table.Cell().Element(BodyCell).AlignCenter().Text(idx.ToString());
                        table.Cell().Element(BodyCell).Text(item.Description).FontSize(9);
                        table.Cell().Element(BodyCell).AlignRight()
                            .Text($"{item.Amount:N2}").FontSize(9);
                        idx++;
                    }
                });

                // ── Totals ───────────────────────────────────────────────────────
                col.Item().PaddingTop(4).AlignRight().Width(240).Column(c =>
                {
                    void TotalRow(string label, decimal amount, bool bold = false, int fontSize = 10)
                    {
                        c.Item().Row(r =>
                        {
                            var labelCell = r.RelativeItem().AlignRight()
                                .Text(label).FontSize(fontSize);
                            if (bold) labelCell.Bold();

                            r.ConstantItem(8);

                            var amtCell = r.ConstantItem(90).AlignRight()
                                .Text($"₹ {amount:N2}").FontSize(fontSize);
                            if (bold) amtCell.Bold();
                        });
                    }

                    c.Item().LineHorizontal(1).LineColor("#CCCCCC");
                    c.Item().PaddingTop(4);

                    TotalRow("Sub-Total",   _data.SubTotal);
                    // PRD FR-13-05: GST split by component, never a flat 3%
                    if (_data.IsInterState)
                    {
                        TotalRow("IGST @ 3% (Metal + Wastage)", _data.GstMetal);
                        if (_data.GstMaking > 0)
                            TotalRow("IGST @ 5% (Making Charges)", _data.GstMaking);
                    }
                    else
                    {
                        var cgstMetal  = Math.Round(_data.GstMetal / 2, 2);
                        var cgstMaking = Math.Round(_data.GstMaking / 2, 2);
                        TotalRow("CGST @ 1.5% (Metal + Wastage)", cgstMetal);
                        TotalRow("SGST @ 1.5% (Metal + Wastage)", _data.GstMetal - cgstMetal);
                        if (_data.GstMaking > 0)
                        {
                            TotalRow("CGST @ 2.5% (Making Charges)", cgstMaking);
                            TotalRow("SGST @ 2.5% (Making Charges)", _data.GstMaking - cgstMaking);
                        }
                    }

                    c.Item().PaddingTop(4).LineHorizontal(2).LineColor(AccentHex);
                    c.Item().PaddingTop(4);

                    TotalRow("TOTAL", _data.TotalAmount, bold: true, fontSize: 13);
                });

                // ── Amount in Words ──────────────────────────────────────────────
                col.Item().PaddingTop(10)
                    .Background("#FAFAF5")
                    .Border(0.5f).BorderColor("#DDDDDD")
                    .Padding(6)
                    .Text($"Amount in Words: {_data.AmountInWords}")
                    .Italic().FontSize(9);

                // ── QR Code + Declaration ────────────────────────────────────────
                col.Item().PaddingTop(16).Row(row =>
                {
                    row.RelativeItem().Column(c =>
                    {
                        c.Item().Text("Declaration").Bold().FontSize(9);
                        c.Item().PaddingTop(4)
                            .Text("We declare that this invoice shows the actual price of the goods "
                                + "described and that all particulars are true and correct.")
                            .FontSize(8).Italic();

                        c.Item().PaddingTop(16).Text("Authorised Signatory").FontSize(9);
                        c.Item().PaddingTop(2).Text(_data.SellerName).FontSize(9).Bold();
                    });

                    if (_data.QrImage != null)
                    {
                        row.ConstantItem(100).AlignRight().Column(c =>
                        {
                            c.Item().Width(90).Height(90).Image(_data.QrImage);
                            c.Item().AlignCenter().Text("Scan to Verify").FontSize(7);
                        });
                    }
                });

                col.Item().PaddingTop(10).AlignCenter()
                    .Text("This is a computer-generated invoice and does not require a physical signature.")
                    .FontSize(8).Italic();
            });
        });
    }
}
