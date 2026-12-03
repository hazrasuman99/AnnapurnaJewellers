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
        var paise = (int)Math.Round((amount - rupees) * 100);

        var rupeesWords = rupees == 0 ? "Zero" : ConvertRupees(rupees);
        var words = rupeesWords + " Rupees";

        if (paise > 0)
            words += $" and {ConvertRupees(paise)} Paise";

        return words + " Only";
    }

    private static string ConvertRupees(long number)
    {
        if (number == 0)
            return "";   // empty string; callers trim before concatenating

        if (number < 20)
            return Units[number];

        if (number < 100)
        {
            var tens = Tens[number / 10];
            var unit = Units[number % 10];
            return unit.Length > 0 ? $"{tens} {unit}" : tens;
        }

        if (number < 1000)
        {
            var rest = ConvertRupees(number % 100);
            return rest.Length > 0
                ? $"{Units[number / 100]} Hundred {rest}"
                : $"{Units[number / 100]} Hundred";
        }

        if (number < 100000)
        {
            var rest = ConvertRupees(number % 1000);
            return rest.Length > 0
                ? $"{ConvertRupees(number / 1000)} Thousand {rest}"
                : $"{ConvertRupees(number / 1000)} Thousand";
        }

        if (number < 10000000)
        {
            var rest = ConvertRupees(number % 100000);
            return rest.Length > 0
                ? $"{ConvertRupees(number / 100000)} Lakh {rest}"
                : $"{ConvertRupees(number / 100000)} Lakh";
        }

        {
            var rest = ConvertRupees(number % 10000000);
            return rest.Length > 0
                ? $"{ConvertRupees(number / 10000000)} Crore {rest}"
                : $"{ConvertRupees(number / 10000000)} Crore";
        }
    }
}
