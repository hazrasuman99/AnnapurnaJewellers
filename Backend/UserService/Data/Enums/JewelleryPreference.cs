namespace UserService.Data.Enums
{
    [Flags]
    public enum JewelleryPreference
    {
        None = 0,
        Gold = 1,
        Diamond = 2,
        Silver = 4,
        Platinum = 8,
        TempleJewellery = 16,
        DailyWear = 32,
        Bridal = 64
    }

}
