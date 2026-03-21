import "dotenv/config";
import { pool } from "../src/lib/db";

type UsersTableRef = {
  schemaName: string;
  tableName: string;
};

const quoteId = (value: string) => `"${value.replaceAll('"', '""')}"`;

const splitTableName = (value: string) => {
  if (value.includes(".")) {
    const [schemaName, tableName] = value.split(".", 2);
    return { schemaName, tableName };
  }

  return { schemaName: "public", tableName: value };
};

const resolveUsersTable = async (): Promise<UsersTableRef | null> => {
  const configured = process.env.NEON_USERS_TABLE?.trim();
  if (configured) {
    const existsResult = await pool.query<{ exists: boolean }>(
      "select to_regclass($1) is not null as exists",
      [configured],
    );

    if (existsResult.rows[0]?.exists) {
      return splitTableName(configured);
    }
  }

  const result = await pool.query<{ table_name: string | null }>(`
    select
      case
        when to_regclass('neon_auth.users_sync') is not null then 'neon_auth.users_sync'
        when to_regclass('auth.users_sync') is not null then 'auth.users_sync'
        when to_regclass('auth.users') is not null then 'auth.users'
        when to_regclass('neon_auth.users') is not null then 'neon_auth.users'
        when to_regclass('public.users') is not null then 'public.users'
        when to_regclass('users') is not null then 'users'
        else null
      end as table_name
  `);

  const tableName = result.rows[0]?.table_name;
  return tableName ? splitTableName(tableName) : null;
};

const getColumns = async (schemaName: string, tableName: string) => {
  const result = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [schemaName, tableName],
  );

  return new Set(result.rows.map((row) => row.column_name));
};

const main = async () => {
  const usersTable = await resolveUsersTable();
  if (!usersTable) {
    throw new Error("Nu am gasit tabelul de utilizatori pentru backfill.");
  }

  const columns = await getColumns(usersTable.schemaName, usersTable.tableName);
  const has = (columnName: string) => columns.has(columnName);

  if (!has("id")) {
    throw new Error("Tabelul de utilizatori nu contine coloana id.");
  }

  const schema = quoteId(usersTable.schemaName);
  const table = quoteId(usersTable.tableName);
  const roleExpr = has("role")
    ? "nullif(lower(u.role::text), '')"
    : has("raw_json")
      ? "nullif(lower(u.raw_json->>'role'), '')"
      : "'user'";
  const bannedExpr = has("banned")
    ? "coalesce(u.banned::boolean, false)"
    : has("raw_json")
      ? "coalesce((u.raw_json->>'banned')::boolean, false)"
      : "false";
  const deletedFilter = has("deleted_at") ? "where u.deleted_at is null" : "";

  await pool.query(`
    insert into public.user_security_state (
      user_id,
      role,
      banned,
      created_at,
      updated_at,
      updated_by
    )
    select
      u.id::text,
      coalesce(${roleExpr}, 'user'),
      ${bannedExpr},
      now(),
      now(),
      'backfill-user-security-state'
    from ${schema}.${table} u
    ${deletedFilter}
    on conflict (user_id) do update
    set
      role = excluded.role,
      banned = excluded.banned,
      updated_at = now(),
      updated_by = 'backfill-user-security-state'
  `);

  const adminCountResult = await pool.query<{ count: number }>(
    `
      select count(*)::int as count
      from public.user_security_state
      where role = 'admin'
        and banned = false
    `,
  );

  const adminCount = Number(adminCountResult.rows[0]?.count ?? 0);
  if (adminCount <= 0) {
    throw new Error(
      "Backfill-ul s-a incheiat fara administratori activi in user_security_state.",
    );
  }

  console.info({
    event: "user_security_state_backfilled",
    usersTable: `${usersTable.schemaName}.${usersTable.tableName}`,
    adminCount,
  });
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
