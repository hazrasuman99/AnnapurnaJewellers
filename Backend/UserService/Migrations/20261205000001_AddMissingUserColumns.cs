using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UserService.Migrations
{
    /// <inheritdoc />
    public partial class AddMissingUserColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // The 20260124171220_UpdateUserTablesss migration failed mid-run (SiteConfig
            // already existed), so the Users table was created by an earlier path without
            // several columns. Add any missing columns idempotently using IF NOT EXISTS.

            // Users table - all columns from the original migration that may be missing
            migrationBuilder.Sql(@"
                ALTER TABLE ""Users""
                ADD COLUMN IF NOT EXISTS ""AuthProvider"" text NOT NULL DEFAULT 'local',
                ADD COLUMN IF NOT EXISTS ""IsEmailVerified"" boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS ""IsMobileVerified"" boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS ""LastLoginAt"" timestamp with time zone NULL,
                ADD COLUMN IF NOT EXISTS ""EmailVerifiedAt"" timestamp with time zone NULL;
            ");

            // Addresses table - AddressLine1/AddressLine2 may be missing too
            migrationBuilder.Sql(@"
                ALTER TABLE ""Addresses""
                ADD COLUMN IF NOT EXISTS ""AddressLine1"" character varying(250) NOT NULL DEFAULT '',
                ADD COLUMN IF NOT EXISTS ""AddressLine2"" character varying(250) NULL;
            ");

            // FamilyProfiles table - create if it doesn't exist at all
            migrationBuilder.Sql(@"
                CREATE TABLE IF NOT EXISTS ""FamilyProfiles"" (
                    ""Id"" uuid NOT NULL,
                    ""UserId"" uuid NOT NULL,
                    ""Label"" character varying(50) NOT NULL,
                    ""Gender"" integer NOT NULL,
                    ""Relationship"" integer NOT NULL,
                    ""DateOfBirth"" timestamp with time zone NULL,
                    ""RingSize"" numeric(5,2) NULL,
                    ""BangleSize"" numeric(5,2) NULL,
                    ""JewelleryPreferences"" integer NOT NULL,
                    ""Notes"" character varying(500) NULL,
                    ""CreatedAt"" timestamp with time zone NOT NULL,
                    CONSTRAINT ""PK_FamilyProfiles"" PRIMARY KEY (""Id""),
                    CONSTRAINT ""FK_FamilyProfiles_Users_UserId"" FOREIGN KEY (""UserId"")
                        REFERENCES ""Users"" (""Id"") ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS ""IX_FamilyProfiles_UserId"" ON ""FamilyProfiles"" (""UserId"");
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "AuthProvider", table: "Users");
            migrationBuilder.DropColumn(name: "IsEmailVerified", table: "Users");
            migrationBuilder.DropColumn(name: "IsMobileVerified", table: "Users");
            migrationBuilder.DropColumn(name: "LastLoginAt", table: "Users");
            migrationBuilder.DropColumn(name: "EmailVerifiedAt", table: "Users");
            migrationBuilder.DropColumn(name: "AddressLine1", table: "Addresses");
            migrationBuilder.DropColumn(name: "AddressLine2", table: "Addresses");
            migrationBuilder.DropTable(name: "FamilyProfiles");
        }
    }
}
