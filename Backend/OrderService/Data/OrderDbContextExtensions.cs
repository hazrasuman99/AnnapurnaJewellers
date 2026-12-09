using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using OrderService.Models;

namespace OrderService.Data
{
    public static class OrderDbContextExtensions
    {
        /// <summary>
        /// Copies the customer's saved address (UserService "Addresses" table, same database)
        /// into a snapshot stored on the order, so later edits to the address don't change past orders.
        /// The address must belong to <paramref name="userId"/>.
        /// </summary>
        public static async Task<AddressSnapshot> CopyAddressSnapshot(
            this OrderDbContext db,
            Guid addressId,
            Guid userId)
        {
            var conn = db.Database.GetDbConnection();
            var opened = conn.State != ConnectionState.Open;
            if (opened) await conn.OpenAsync();
            try
            {
                await using var cmd = conn.CreateCommand();
                cmd.Transaction = db.Database.CurrentTransaction?.GetDbTransaction();
                cmd.CommandText = """
                    SELECT "RecipientName", "RecipientPhone", "AddressLine1", "AddressLine2",
                           "City", "State", "PostalCode", "Country"
                    FROM "Addresses"
                    WHERE "Id" = @id AND "UserId" = @uid
                    """;
                var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = addressId; cmd.Parameters.Add(pId);
                var pUid = cmd.CreateParameter(); pUid.ParameterName = "uid"; pUid.Value = userId; cmd.Parameters.Add(pUid);

                await using var r = await cmd.ExecuteReaderAsync();
                if (!await r.ReadAsync())
                    throw new InvalidOperationException("Delivery address not found for this customer.");

                return new AddressSnapshot
                {
                    RecipientName  = r.GetString(0),
                    RecipientPhone = r.GetString(1),
                    AddressLine1   = r.GetString(2),
                    AddressLine2   = r.IsDBNull(3) ? null : r.GetString(3),
                    City           = r.GetString(4),
                    State          = r.GetString(5),
                    PostalCode     = r.GetString(6),
                    Country        = r.GetString(7)
                };
            }
            finally
            {
                if (opened) await conn.CloseAsync();
            }
        }
    }
}
