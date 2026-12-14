using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UserService.Migrations
{
    /// <summary>
    /// Some databases still have an old required "IsPhoneNumberVerified" column that the code no longer
    /// knows about (it uses IsMobileVerified). It made every new account fail to save. Its values are
    /// kept in IsMobileVerified, then it is removed. Safe on databases that never had it.
    /// </summary>
    public partial class DropStrayPhoneVerifiedColumn : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns
                               WHERE table_name = 'Users' AND column_name = 'IsPhoneNumberVerified') THEN
                        UPDATE "Users" SET "IsMobileVerified" = TRUE WHERE "IsPhoneNumberVerified" = TRUE;
                        ALTER TABLE "Users" DROP COLUMN "IsPhoneNumberVerified";
                    END IF;
                END $$;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
        }
    }
}
