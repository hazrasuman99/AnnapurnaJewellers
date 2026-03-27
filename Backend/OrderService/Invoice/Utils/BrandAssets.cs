namespace OrderService.Invoice.Utils
{
    public static class BrandAssets
    {
        public static byte[] Logo =>
            File.ReadAllBytes(
                Path.Combine(AppContext.BaseDirectory, "Assets", "logo.png")
            );
    }
}
