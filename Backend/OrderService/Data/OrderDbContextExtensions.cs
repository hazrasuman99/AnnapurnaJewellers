using OrderService.Models;

namespace OrderService.Data
{
    public static class OrderDbContextExtensions
    {
        public static async Task<AddressSnapshot> CopyAddressSnapshot(
            this OrderDbContext db,
            Guid addressId)
        {
            // TEMP: fetched from UserService later
            return new AddressSnapshot
            {
                RecipientName = "Snapshot Name",
                RecipientPhone = "9999999999",
                AddressLine1 = "Snapshot Address",
                City = "City",
                State = "State",
                PostalCode = "000000",
                Country = "India"
            };
        }
    }
}
