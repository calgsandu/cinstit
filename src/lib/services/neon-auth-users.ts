import { pool } from "@/lib/db";

export type NeonAuthUser = {
  id: string;
  email: string | null;
  name: string | null;
  role: string | null;
  banned: boolean;
  emailVerified: boolean;
  createdAt: string | null;
};

type UsersTableRef = {
  schemaName: string;
  tableName: string;
};

const CACHE_TTL_MS = 5 * 60 * 1000;
let tableCache: { value: UsersTableRef | null; expiresAt: number } | null = null;
const columnsCache = new Map<string, { cols: Set<string>; expiresAt: number }>();

const splitTableName = (value: string) => {
  if (value.includes(".")) {
    const [schemaName, tableName] = value.split(".", 2);
    return { schemaName, tableName };
  }
  return { schemaName: "public", tableName: value };
};

const quoteId = (value: string) => `"${value.replaceAll('"', '""')}"`;

const resolveUsersTable = async (): Promise<UsersTableRef | null> => {
  const now = Date.now();
  if (tableCache && tableCache.expiresAt > now) {
    return tableCache.value;
  }

  const configured = process.env.NEON_USERS_TABLE?.trim();
  if (configured) {
    const existsResult = await pool.query<{ exists: boolean }>(
      "select to_regclass($1) is not null as exists",
      [configured],
    );

    if (existsResult.rows[0]?.exists) {
      const value = splitTableName(configured);
      tableCache = { value, expiresAt: now + CACHE_TTL_MS };
      return value;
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
  const value = tableName ? splitTableName(tableName) : null;
  tableCache = { value, expiresAt: now + CACHE_TTL_MS };
  return value;
};

const getColumns = async (schemaName: string, tableName: string) => {
  const key = `${schemaName}.${tableName}`;
  const now = Date.now();
  const cached = columnsCache.get(key);
  if (cached && cached.expiresAt > now) return cached.cols;

  const result = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [schemaName, tableName],
  );

  const cols = new Set(result.rows.map((row) => row.column_name));
  columnsCache.set(key, { cols, expiresAt: now + CACHE_TTL_MS });
  return cols;
};

const getColumnRef = (cols: Set<string>, candidates: string[]) => {
  const columnName = candidates.find((candidate) => cols.has(candidate));
  return columnName ? `u.${quoteId(columnName)}` : null;
};

const queryOne = async (
  usersTable: UsersTableRef,
  whereClause: string,
  params: unknown[],
): Promise<NeonAuthUser | null> => {
  const cols = await getColumns(usersTable.schemaName, usersTable.tableName);
  const has = (col: string) => cols.has(col);

  if (!has("id")) return null;

  const schema = quoteId(usersTable.schemaName);
  const table = quoteId(usersTable.tableName);
  const emailColumn = getColumnRef(cols, ["email"]);
  const nameColumn = getColumnRef(cols, ["name"]);
  const roleColumn = getColumnRef(cols, ["role"]);
  const bannedColumn = getColumnRef(cols, ["banned"]);
  const emailVerifiedColumn = getColumnRef(cols, ["email_verified", "emailVerified"]);
  const createdAtColumn = getColumnRef(cols, ["created_at", "createdAt"]);
  const deletedAtColumn = getColumnRef(cols, ["deleted_at", "deletedAt"]);

  const emailExpr = emailColumn
    ? `${emailColumn}::text`
    : has("raw_json")
      ? "nullif(u.raw_json->>'email', '')"
      : "null";
  const nameExpr = nameColumn
    ? `nullif(${nameColumn}::text, '')`
    : has("raw_json")
      ? "nullif(u.raw_json->>'name', '')"
      : "null";
  const roleExpr = roleColumn
    ? `nullif(lower(${roleColumn}::text), '')`
    : has("raw_json")
      ? "nullif(lower(u.raw_json->>'role'), '')"
      : "'user'";
  const bannedExpr = bannedColumn
    ? `coalesce(${bannedColumn}::boolean, false)`
    : has("raw_json")
      ? "coalesce((u.raw_json->>'banned')::boolean, false)"
      : "false";
  const emailVerifiedExpr = emailVerifiedColumn
    ? `coalesce(${emailVerifiedColumn}::boolean, false)`
    : has("raw_json")
      ? "coalesce((u.raw_json->>'email_verified')::boolean, false)"
      : "false";
  const createdAtExpr = createdAtColumn ?? "null";

  const where = [whereClause];
  if (deletedAtColumn) where.push(`${deletedAtColumn} is null`);

  const result = await pool.query<{
    id: string;
    email: string | null;
    name: string | null;
    role: string | null;
    banned: boolean;
    email_verified: boolean;
    created_at: string | null;
  }>(
    `
      select
        u.id::text as id,
        ${emailExpr} as email,
        ${nameExpr} as name,
        ${roleExpr} as role,
        ${bannedExpr} as banned,
        ${emailVerifiedExpr} as email_verified,
        ${createdAtExpr} as created_at
      from ${schema}.${table} u
      where ${where.join(" and ")}
      limit 1
    `,
    params,
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    banned: Boolean(row.banned),
    emailVerified: Boolean(row.email_verified),
    createdAt: row.created_at,
  };
};

export const getNeonUserById = async (userId: string) => {
  const usersTable = await resolveUsersTable();
  if (!usersTable) return null;
  return queryOne(usersTable, "lower(u.id::text) = lower($1)", [userId.trim()]);
};

export const getNeonUserByEmail = async (email: string) => {
  const usersTable = await resolveUsersTable();
  if (!usersTable) return null;
  return queryOne(usersTable, "lower(coalesce(u.email::text, '')) = lower($1)", [
    email.trim(),
  ]);
};
