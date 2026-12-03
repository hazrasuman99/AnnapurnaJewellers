namespace OrderService.Invoice.Utils
{
    public static class BrandAssets
    {
        /// <summary>
        /// Returns the shop logo PNG bytes, or null if the file is missing.
        /// The invoice template handles null by omitting the logo image gracefully.
        /// </summary>
        public static byte[]? Logo
        {
            get
            {
                try
                {
                    var path = Path.Combine(AppContext.BaseDirectory, "Assets", "logo.png");
                    return File.Exists(path) ? File.ReadAllBytes(path) : null;
                }
                catch
                {
                    return null;
                }
            }
        }
    }
}
