namespace OrderService.Invoice.Utils;

public static class IndianCurrencyConverter
{
    private static readonly string[] Units =
    {
        "", "One", "Two", "Three", "Four", "Five",
        "Six", "Seven", "Eight", "Nine", "Ten",
        "Eleven", "Twelve", "Thirteen", "Fourteen",
        "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
    };

    private static readonly string[] Tens =
    {
        "", "", "Twenty", "Thirty", "Forty",
        "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    };

    public static string ToWords(decimal amount)
    {
        var rupees = (long)Math.Floor(amount);
        var paise = (int)((amount - rupees) * 100);

        var words = ConvertRupees(rupees) + " Rupees";

        if (paise > 0)
            words += $" and {ConvertRupees(paise)} Paise";

        return words + " Only";
    }

    private static string ConvertRupees(long number)
    {
        if (number == 0)
            return "Zero";

        if (number < 20)
            return Units[number];

        if (number < 100)
            return Tens[number / 10] + " " + Units[number % 10];

        if (number < 1000)
            return Units[number / 100] + " Hundred " + ConvertRupees(number % 100);

        if (number < 100000)
            return ConvertRupees(number / 1000) + " Thousand " + ConvertRupees(number % 1000);

        if (number < 10000000)
            return ConvertRupees(number / 100000) + " Lakh " + ConvertRupees(number % 100000);

        return ConvertRupees(number / 10000000) + " Crore " + ConvertRupees(number % 10000000);
    }
}
