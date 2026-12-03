using Microsoft.EntityFrameworkCore.Migrations;
using NpgsqlTypes;

#nullable disable

namespace ProductService.Migrations;

/// <inheritdoc />
public partial class AddMod13SearchVector : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // ── 1. Add tsvector column ────────────────────────────────────────────
        migrationBuilder.AddColumn<NpgsqlTsVector>(
            name: "SearchVector",
            table: "Products",
            type: "tsvector",
            nullable: true);

        // ── 2. GIN index for fast full-text queries ───────────────────────────
        migrationBuilder.CreateIndex(
            name: "IX_Products_SearchVector",
            table: "Products",
            column: "SearchVector")
            .Annotation("Npgsql:IndexMethod", "GIN");

        // ── 3. Populate existing rows ─────────────────────────────────────────
        migrationBuilder.Sql(@"
            UPDATE ""Products""
            SET ""SearchVector"" =
                setweight(to_tsvector('english', coalesce(""Name"", '')), 'A') ||
                setweight(to_tsvector('english', coalesce(""Description"", '')), 'B') ||
                setweight(to_tsvector('english', coalesce(""HsnCode"", '')), 'D');
        ");

        // ── 4. Trigger: keep SearchVector in sync on insert / update ──────────
        migrationBuilder.Sql(@"
            CREATE OR REPLACE FUNCTION products_search_vector_update()
            RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                NEW.""SearchVector"" :=
                    setweight(to_tsvector('english', coalesce(NEW.""Name"", '')), 'A') ||
                    setweight(to_tsvector('english', coalesce(NEW.""Description"", '')), 'B') ||
                    setweight(to_tsvector('english', coalesce(NEW.""HsnCode"", '')), 'D');
                RETURN NEW;
            END;
            $$;
        ");

        migrationBuilder.Sql(@"
            CREATE TRIGGER trg_products_search_vector
            BEFORE INSERT OR UPDATE OF ""Name"", ""Description"", ""HsnCode""
            ON ""Products""
            FOR EACH ROW EXECUTE FUNCTION products_search_vector_update();
        ");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(@"DROP TRIGGER IF EXISTS trg_products_search_vector ON ""Products"";");
        migrationBuilder.Sql(@"DROP FUNCTION IF EXISTS products_search_vector_update();");
        migrationBuilder.DropIndex(name: "IX_Products_SearchVector", table: "Products");
        migrationBuilder.DropColumn(name: "SearchVector", table: "Products");
    }
}
