namespace OrderService.Invoice.IService
{
    public interface IInvoiceService
    {
        Task<byte[]> GenerateInvoicePdfAsync(Guid orderId);
    }
}
