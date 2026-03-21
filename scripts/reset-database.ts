import "dotenv/config";

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Pool, neonConfig } from "@neondatabase/serverless";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined.");
}

if (!globalThis.WebSocket) {
  throw new Error("WebSocket is not available in this runtime.");
}

neonConfig.webSocketConstructor = globalThis.WebSocket;

const AUTH_DATA_TABLES = [
  `neon_auth.account`,
  `neon_auth.invitation`,
  `neon_auth.member`,
  `neon_auth.organization`,
  `neon_auth.session`,
  `neon_auth.verification`,
  `neon_auth."user"`,
] as const;

type ResetOptions = {
  force: boolean;
  wipeAuth: boolean;
};

type TableCountRow = {
  table_schema: string;
  table_name: string;
  row_count: number;
};

const parseArgs = (): ResetOptions => {
  const args = new Set(process.argv.slice(2));
  return {
    force: args.has("--force"),
    wipeAuth: args.has("--wipe-auth"),
  };
};

const createPool = () =>
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

const loadExpectedMigrationCount = () => {
  const journalPath = path.join(
    projectRoot,
    "src/lib/db/migrations/meta/_journal.json",
  );
  const raw = readFileSync(journalPath, "utf8");
  const parsed = JSON.parse(raw) as { entries?: unknown[] };
  return Array.isArray(parsed.entries) ? parsed.entries.length : 0;
};

const getTableCounts = async (pool: Pool) => {
  const result = await pool.query<TableCountRow>(`
    select
      table_schema,
      table_name,
      (
        xpath(
          '/row/cnt/text()',
          query_to_xml(
            format('select count(*) as cnt from %I.%I', table_schema, table_name),
            false,
            true,
            ''
          )
        )
      )[1]::text::int as row_count
    from information_schema.tables
    where table_type = 'BASE TABLE'
      and table_schema in ('public', 'neon_auth', 'drizzle')
    order by table_schema, table_name
  `);

  return result.rows;
};

const summarizeCounts = (rows: TableCountRow[]) => {
  const summary = new Map<string, number>();

  for (const row of rows) {
    const current = summary.get(row.table_schema) ?? 0;
    summary.set(row.table_schema, current + Number(row.row_count ?? 0));
  }

  return Object.fromEntries(summary);
};

const runPackageScript = (scriptName: string) => {
  execFileSync("pnpm", ["run", scriptName], {
    cwd: projectRoot,
    env: process.env,
    stdio: "inherit",
  });
};

const resetSchemas = async (pool: Pool) => {
  await pool.query(`drop schema if exists public cascade`);
  await pool.query(`create schema public`);
  await pool.query(`grant all on schema public to current_user`);

  await pool.query(`drop schema if exists drizzle cascade`);
  await pool.query(`create schema drizzle`);
  await pool.query(`grant all on schema drizzle to current_user`);
};

const wipeAuthData = async (pool: Pool) => {
  await pool.query(`
    truncate table ${AUTH_DATA_TABLES.join(", ")}
    restart identity cascade
  `);
};

const verifyReset = async () => {
  const pool = createPool();
  try {
    const tableCounts = await getTableCounts(pool);
    const drizzleRows = await pool.query<{ count: number }>(`
      select count(*)::int as count
      from drizzle.__drizzle_migrations
    `);
    const publicTables = await pool.query<{ table_name: string }>(`
      select table_name
      from information_schema.tables
      where table_schema = 'public'
      order by table_name
    `);

    return {
      counts: tableCounts,
      summary: summarizeCounts(tableCounts),
      migrationCount: Number(drizzleRows.rows[0]?.count ?? 0),
      publicTables: publicTables.rows.map((row) => row.table_name),
    };
  } finally {
    await pool.end();
  }
};

const main = async () => {
  const options = parseArgs();
  if (!options.force) {
    throw new Error(
      "Refusing to reset the database without --force. This operation is destructive.",
    );
  }

  const expectedMigrationCount = loadExpectedMigrationCount();
  const pool = createPool();

  try {
    const beforeCounts = await getTableCounts(pool);
    console.info({
      event: "database_reset_started",
      wipeAuth: options.wipeAuth,
      before: summarizeCounts(beforeCounts),
    });

    if (options.wipeAuth) {
      await wipeAuthData(pool);
    }

    await resetSchemas(pool);
  } finally {
    await pool.end();
  }

  runPackageScript("db:migrate");

  if (!options.wipeAuth) {
    runPackageScript("backfill:user-security");
  }

  const verification = await verifyReset();
  const authSummary =
    verification.counts
      .filter((row) => row.table_schema === "neon_auth")
      .reduce((sum, row) => sum + Number(row.row_count ?? 0), 0) ?? 0;

  if (verification.migrationCount !== expectedMigrationCount) {
    throw new Error(
      `Expected ${expectedMigrationCount} migrations after reset, found ${verification.migrationCount}.`,
    );
  }

  console.info({
    event: "database_reset_completed",
    wipeAuth: options.wipeAuth,
    summary: verification.summary,
    authRows: authSummary,
    publicTables: verification.publicTables,
    migrationCount: verification.migrationCount,
  });

  if (options.wipeAuth) {
    console.info(
      "Auth data was wiped. After creating a fresh account, promote it to admin before using the admin panel.",
    );
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
