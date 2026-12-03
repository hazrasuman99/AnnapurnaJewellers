namespace OrderService.Invoice.InvoiceModels
{
    public class InvoiceData
    {
        public string SellerName { get; set; } = "";
        public string SellerGst { get; set; } = "";
        public string SellerAddress { get; set; } = "";


        // ---------- Branding ----------
        public byte[]? Logo { get; set; }
        public string FooterText { get; set; } = "";

        public string InvoiceNumber { get; set; } = "";
        public DateTime InvoiceDate { get; set; }

        public string BuyerName { get; set; } = "";
        public string BuyerAddress { get; set; } = "";
        public string BuyerPhone { get; set; } = "";

        public decimal SubTotal { get; set; }
        public decimal CgstAmount { get; set; }
        public decimal SgstAmount { get; set; }
        public decimal TotalAmount { get; set; }

        public string AmountInWords { get; set; } = "";
        public byte[]? QrImage { get; set; }

        public List<InvoiceItem> Items { get; set; } = new();
    }

}
