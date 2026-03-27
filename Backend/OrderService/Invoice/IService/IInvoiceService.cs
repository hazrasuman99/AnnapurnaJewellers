namespace OrderService.Invoice.IService
{
    public interface IInvoiceService
    {
        byte[] GenerateInvoicePdf(Guid orderId);
    }
}
