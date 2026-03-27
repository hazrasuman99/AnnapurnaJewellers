namespace OrderService.Invoice.InvoiceModels
{
    public class InvoiceItem
    {
        public string Description { get; set; } = null!;
        public decimal Amount { get; set; }
    }
}
