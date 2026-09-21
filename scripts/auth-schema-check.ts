import "dotenv/config";

import { Pool } from "pg";
import { admin } from "better-auth/plugins";
import { getMigrations } from "better-auth/db/migration";

/**
 * Compara tabelele de auth din baza cu cele pe care Better Auth le asteapta.
 *
 * De ce exista: schema `neon_auth` a fost creata de serviciul gazduit Neon Auth
 * (care e tot Better Auth, dar alta versiune). Dupa restaurarea dump-ului pe
 * Postgres-ul nostru vrem sa stim exact ce lipseste, inainte sa afle un
 * utilizator la login.
 *
 *   pnpm auth:schema              — raporteaza diferentele, iese cu 1 daca exista
 *   pnpm auth:schema -- --sql     — tipareste SQL-ul care ar aduce schema la zi
 *   pnpm auth:schema -- --apply   — chiar aplica lipsurile
 *
 * Lista de plugin-uri trebuie sa ramana aceeasi ca in src/lib/server/auth.ts;
 * doar plugin-urile schimba tabelele, iar nextCookies() nu adauga niciunul.
 */

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined.");
}

const mode = process.argv.includes("--apply")
  ? "apply"
  : process.argv.includes("--sql")
    ? "sql"
    : "check";

const main = async () => {
  const pool = new Pool({
    connectionString: databaseUrl,
    options: "-c search_path=neon_auth,public",
  });

  try {
    await pool.query("create schema if not exists neon_auth");

    const { toBeCreated, toBeAdded, runMigrations, compileMigrations } =
      await getMigrations({
        database: pool,
        secret: "schema-check-only-secret-32-characters",
        baseURL: "http://localhost",
        emailAndPassword: { enabled: true },
        plugins: [admin()],
      });

    if (mode === "sql") {
      console.log(await compileMigrations());
      return;
    }

    const describe = (
      label: string,
      entries: { table: string; fields: Record<string, unknown> }[],
    ) => {
      if (entries.length === 0) {
        console.log(`${label}: nimic`);
        return;
      }
      console.log(`${label}:`);
      for (const entry of entries) {
        console.log(`  ${entry.table}: ${Object.keys(entry.fields).join(", ")}`);
      }
    };

    describe("Tabele care lipsesc", toBeCreated);
    describe("Coloane care lipsesc", toBeAdded);

    // getMigrations verifica doar ce EXISTA, nu si ce TIP are. Tabelele create
    // de Neon folosesc chei `uuid`, iar generatorul implicit de id-uri din
    // Better Auth produce siruri base62 pe care Postgres le respinge cu
    // `invalid input syntax for type uuid`. Verificarea asta a lipsit o data.
    const idTypes = await pool.query<{ table_name: string; data_type: string }>(
      `select distinct table_name, data_type
         from information_schema.columns
        where table_schema = 'neon_auth'
          and (column_name = 'id' or column_name like '%Id')
          and data_type = 'uuid'
        order by table_name`,
    );

    if (idTypes.rows.length > 0) {
      const tables = idTypes.rows.map((r) => r.table_name).join(", ");
      console.log(`\nChei uuid in: ${tables}`);
      console.log(
        'Deci src/lib/server/auth.ts are nevoie de advanced.database.generateId: "uuid".',
      );
    }

    if (mode === "apply") {
      if (toBeCreated.length === 0 && toBeAdded.length === 0) {
        console.log("Nimic de aplicat.");
        return;
      }
      await runMigrations();
      console.log("Aplicat.");
      return;
    }

    if (toBeCreated.length > 0 || toBeAdded.length > 0) {
      console.error(
        "\nSchema neon_auth nu acopera ce cere Better Auth. Ruleaza cu --sql ca sa vezi diferenta.",
      );
      process.exitCode = 1;
      return;
    }

    console.log("\nSchema neon_auth e completa pentru Better Auth.");
  } finally {
    await pool.end();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
