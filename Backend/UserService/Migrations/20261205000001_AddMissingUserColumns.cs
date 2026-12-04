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
            // some columns. Add any missing columns idempotently.
            migrationBuilder.Sql(@"
                ALTER TABLE ""Users""
                ADD COLUMN IF NOT EXISTS ""IsMobileVerified"" boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS ""IsEmailVerified"" boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS ""AuthProvider"" text NOT NULL DEFAULT 'local',
                ADD COLUMN IF NOT EXISTS ""EmailVerifiedAt"" timestamp with time zone NULL;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsMobileVerified",
                table: "Users");
        }
    }
}
