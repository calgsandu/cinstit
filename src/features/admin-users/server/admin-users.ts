import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, pool } from "@/lib/db";
import {
  adrese,
  comenzi,
  cosuri,
  dorinte,
  dorinteItems,
  imaginiProduse,
  itemeComanda,
  itemeCos,
  plati,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import type {
  AdminOrder,
  OrderItem,
} from "@/features/orders";
import type {
  AdminUser,
  CartItem,
  UserAddress,
  UserRole,
  WishlistItem,
} from "@/features/admin-users/types";
import {
  normalizeOrderStatus,
  parseOrThrow,
  normalizePaymentStatus,
  toIso,
} from "@/lib/utils/normalizers";
import { ADMIN_PAGE_SIZE, buildPaginationMeta } from "@/lib/pagination";
import { setUserSecurityBanState, upsertUserSecurityState } from "@/lib/server/user-security";
import {
  invalidateUserSessions,
  unblockUserSessions,
} from "@/lib/server/session-invalidation";

type PaginatedUsersData = {
  users: AdminUser[];
  orders: AdminOrder[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

type NeonUserRow = {
  id: string;
  email: string | null;
  name: string | null;
  role: string | null;
  banned: boolean | null;
  email_verified: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  last_login: string | null;
};

type UsersTableRef = {
  schemaName: string;
  tableName: string;
};

type OrderBaseRow = {
  id: number;
  userId: string | null;
  emailVizitator: string | null;
  telefon: string | null;
  esteGuest: boolean | null;
  subtotal: string | null;
  taxa: string | null;
  discount: string | null;
  total: string | null;
  status: string | null;
  createdAt: string | null;
  adresaId: number;
};

const paginationInputSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  q: z.string().optional(),
  role: z.enum(["all", "admin", "user"]).optional(),
});
const userIdSchema = z.string().trim().min(1, "ID utilizator invalid.");
const setBannedInputSchema = z.object({
  userId: userIdSchema,
  banned: z.boolean(),
});
const USERS_METADATA_CACHE_TTL_MS = 5 * 60 * 1000;
const USERS_LIST_MAX_ORDERS_PER_USER = 5;
let usersTableRefCache:
  | { value: UsersTableRef | null; expiresAt: number }
  | null = null;
const usersTableColumnsCache = new Map<
  string,
  { columns: Set<string>; expiresAt: number }
>();

const quoteIdentifier = (value: string) => `"${value.replaceAll('"', '""')}"`;

const getColumnRef = (columns: Set<string>, candidates: string[]) => {
  const columnName = candidates.find((candidate) => columns.has(candidate));
  return columnName ? `u.${quoteIdentifier(columnName)}` : null;
};

const splitTableName = (value: string) => {
  if (value.includes(".")) {
    const [schemaName, tableName] = value.split(".", 2);
    return { schemaName, tableName };
  }

  return { schemaName: "public", tableName: value };
};

const toOptionalIso = (value?: string | null) => {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
};

const normalizeRole = (value?: string | null): UserRole => {
  if (value?.toLowerCase() === "admin") return "admin";
  return "user";
};

const getUsersTableColumns = async (schemaName: string, tableName: string) => {
  const tableKey = `${schemaName}.${tableName}`;
  const now = Date.now();
  const cached = usersTableColumnsCache.get(tableKey);
  if (cached && cached.expiresAt > now) {
    return cached.columns;
  }

  const columnsResult = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [schemaName, tableName],
  );
  const columns = new Set(columnsResult.rows.map((row) => row.column_name));
  usersTableColumnsCache.set(tableKey, {
    columns,
    expiresAt: now + USERS_METADATA_CACHE_TTL_MS,
  });

  return columns;
};

const resolveUsersTable = async (): Promise<UsersTableRef | null> => {
  const now = Date.now();
  if (usersTableRefCache && usersTableRefCache.expiresAt > now) {
    return usersTableRefCache.value;
  }

  const configuredUsersTable = process.env.NEON_USERS_TABLE?.trim();
  if (configuredUsersTable) {
    const existsResult = await pool.query<{ exists: boolean }>(
      "select to_regclass($1) is not null as exists",
      [configuredUsersTable],
    );
    if (existsResult.rows[0]?.exists) {
      const resolved = splitTableName(configuredUsersTable);
      usersTableRefCache = {
        value: resolved,
        expiresAt: now + USERS_METADATA_CACHE_TTL_MS,
      };
      return resolved;
    }
  }

  const tableResult = await pool.query<{ table_name: string | null }>(`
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

  const tableName = tableResult.rows[0]?.table_name;
  const resolved = tableName ? splitTableName(tableName) : null;
  usersTableRefCache = {
    value: resolved,
    expiresAt: now + USERS_METADATA_CACHE_TTL_MS,
  };

  return resolved;
};

const getUserByIdRow = async (userId: string): Promise<NeonUserRow | null> => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return null;

  const usersTable = await resolveUsersTable();
  if (!usersTable) return null;

  const rows = await queryUsersTable(
    usersTable.schemaName,
    usersTable.tableName,
    { userId: normalizedUserId },
  );

  return rows.rows[0] ?? null;
};

const queryUsersTable = async (
  schemaName: string,
  baseTableName: string,
  options?: {
    userId?: string;
    page?: number;
    pageSize?: number;
    withTotal?: boolean;
    q?: string;
    role?: "all" | "admin" | "user";
  },
): Promise<{ rows: NeonUserRow[]; totalItems: number }> => {
  const normalizedPageSize = Math.max(
    1,
    Math.min(ADMIN_PAGE_SIZE, Math.trunc(options?.pageSize ?? ADMIN_PAGE_SIZE)),
  );
  const requestedPage = Math.max(1, Math.trunc(options?.page ?? 1));
  const userId = options?.userId?.trim() || undefined;
  const normalizedSearch = options?.q?.trim() ?? "";
  const hasSearch = normalizedSearch.length > 0;
  const roleFilter = options?.role ?? "all";
  const columns = await getUsersTableColumns(schemaName, baseTableName);
  const has = (columnName: string) => columns.has(columnName);

  if (!has("id")) {
    return { rows: [], totalItems: 0 };
  }

  const idExpr = "u.id::text";
  const emailColumn = getColumnRef(columns, ["email"]);
  const nameColumn = getColumnRef(columns, ["name"]);
  const emailVerifiedColumn = getColumnRef(columns, [
    "email_verified",
    "emailVerified",
  ]);
  const createdAtColumn = getColumnRef(columns, ["created_at", "createdAt"]);
  const updatedAtColumn = getColumnRef(columns, ["updated_at", "updatedAt"]);
  const lastSignInColumn = getColumnRef(columns, [
    "last_sign_in_at",
    "lastSignInAt",
  ]);
  const lastLoginColumn = getColumnRef(columns, ["last_login_at", "lastLoginAt"]);
  const deletedAtColumn = getColumnRef(columns, ["deleted_at", "deletedAt"]);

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
  const roleExpr = "coalesce(nullif(lower(uss.role::text), ''), 'user')";
  const bannedExpr = "coalesce(uss.banned, false)";
  const emailVerifiedExpr = emailVerifiedColumn
    ? `coalesce(${emailVerifiedColumn}::boolean, false)`
    : has("raw_json")
      ? "coalesce((u.raw_json->>'email_verified')::boolean, false)"
      : "false";
  const createdAtExpr = createdAtColumn ?? "null";
  const updatedAtExpr = updatedAtColumn ?? createdAtExpr;
  const lastLoginExpr = lastSignInColumn
    ? lastSignInColumn
    : lastLoginColumn
      ? lastLoginColumn
      : "null";
  const conditions: string[] = [`${emailExpr} is not null`];
  if (deletedAtColumn) {
    conditions.push(`${deletedAtColumn} is null`);
  }

  const params: unknown[] = [];
  if (userId) {
    params.push(userId);
    conditions.push(`lower(u.id::text) = lower($${params.length})`);
  }
  if (hasSearch) {
    params.push(`%${normalizedSearch}%`);
    const searchParam = `$${params.length}`;
    conditions.push(
      `(
        ${idExpr} ilike ${searchParam}
        or coalesce(${emailExpr}, '') ilike ${searchParam}
        or coalesce(${nameExpr}, '') ilike ${searchParam}
      )`,
    );
  }
  if (roleFilter !== "all") {
    params.push(roleFilter);
    conditions.push(`coalesce(${roleExpr}, 'user') = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
  const orderByClause = createdAtColumn
    ? `order by ${createdAtColumn} desc`
    : "order by u.id";
  let totalItems = 0;
  if (userId) {
    totalItems = 1;
  } else if (options?.withTotal) {
    const countQuery = `
      select count(*)::int as total
      from ${quoteIdentifier(schemaName)}.${quoteIdentifier(baseTableName)} as u
      left join public.user_security_state as uss on uss.user_id = u.id::text
      ${whereClause}
    `;
    const countResult = await pool.query<{ total: number }>(countQuery, params);
    totalItems = Number(countResult.rows[0]?.total ?? 0);
  }

  const totalPages = userId
    ? 1
    : Math.max(1, Math.ceil(totalItems / normalizedPageSize));
  const normalizedPage = userId
    ? 1
    : Math.max(1, Math.min(totalPages, requestedPage));
  const offset = userId ? 0 : (normalizedPage - 1) * normalizedPageSize;

  let limitClause = "";
  if (userId) {
    limitClause = "limit 1";
  } else {
    params.push(normalizedPageSize);
    params.push(offset);
    limitClause = `limit $${params.length - 1} offset $${params.length}`;
  }

  const queryText = `
    select
      ${idExpr} as id,
      ${emailExpr} as email,
      ${nameExpr} as name,
      ${roleExpr} as role,
      ${bannedExpr} as banned,
      ${emailVerifiedExpr} as email_verified,
      ${createdAtExpr} as created_at,
      ${updatedAtExpr} as updated_at,
      ${lastLoginExpr} as last_login
    from ${quoteIdentifier(schemaName)}.${quoteIdentifier(baseTableName)} as u
    left join public.user_security_state as uss on uss.user_id = u.id::text
    ${whereClause}
    ${orderByClause}
    ${limitClause}
  `;

  const rowsResult = await pool.query<NeonUserRow>(queryText, params);
  return {
    rows: rowsResult.rows,
    totalItems: userId ? (rowsResult.rows.length > 0 ? 1 : 0) : totalItems,
  };
};

type UserRelations = {
  addressesByUserId: Map<string, UserAddress[]>;
  wishlistByUserId: Map<string, WishlistItem[]>;
  cartByUserId: Map<string, CartItem[]>;
};

const getUserRelations = async (userIds: string[]): Promise<UserRelations> => {
  if (userIds.length === 0) {
    return {
      addressesByUserId: new Map(),
      wishlistByUserId: new Map(),
      cartByUserId: new Map(),
    };
  }

  const [addressRows, wishlistRows, cartRows] = await Promise.all([
    db
      .select({
        userId: adrese.userId,
        id: adrese.id,
        label: adrese.label,
        oras: adrese.oras,
        strada: adrese.strada,
        esteDefault: adrese.esteDefault,
      })
      .from(adrese)
      .where(and(eq(adrese.tip, "user"), inArray(adrese.userId, userIds))),
    db
      .select({
        userId: dorinte.userId,
        variantId: dorinteItems.variantaProdusId,
        variantName: varianteProduse.nume,
        productName: produse.nume,
        image: imaginiProduse.url,
      })
      .from(dorinte)
      .innerJoin(dorinteItems, eq(dorinteItems.dorinteId, dorinte.id))
      .leftJoin(
        varianteProduse,
        eq(varianteProduse.id, dorinteItems.variantaProdusId),
      )
      .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
      .leftJoin(
        imaginiProduse,
        eq(imaginiProduse.variantaProdusId, dorinteItems.variantaProdusId),
      )
      .where(inArray(dorinte.userId, userIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
    db
      .select({
        userId: cosuri.userId,
        cartItemId: itemeCos.id,
        qty: itemeCos.cantitate,
        variantId: itemeCos.variantaProdusId,
        variantName: varianteProduse.nume,
        productName: produse.nume,
        image: imaginiProduse.url,
      })
      .from(cosuri)
      .innerJoin(itemeCos, eq(itemeCos.cosId, cosuri.id))
      .leftJoin(varianteProduse, eq(varianteProduse.id, itemeCos.variantaProdusId))
      .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
      .leftJoin(
        imaginiProduse,
        eq(imaginiProduse.variantaProdusId, itemeCos.variantaProdusId),
      )
      .where(inArray(cosuri.userId, userIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
  ]);

  const addressesByUserId = new Map<string, UserAddress[]>();
  addressRows.forEach((row) => {
    if (!row.userId) return;
    const bucket = addressesByUserId.get(row.userId) ?? [];
    bucket.push({
      id: String(row.id),
      label: row.label ?? "Adresa",
      city: row.oras,
      addressLine: row.strada,
      isDefault: row.esteDefault ?? false,
    });
    addressesByUserId.set(row.userId, bucket);
  });

  const wishlistByUserId = new Map<string, WishlistItem[]>();
  const seenWishlist = new Set<string>();
  wishlistRows.forEach((row) => {
    const userId = row.userId;
    if (!userId) return;
    const dedupeKey = `${userId}:${row.variantId}`;
    if (seenWishlist.has(dedupeKey)) return;
    seenWishlist.add(dedupeKey);

    const bucket = wishlistByUserId.get(userId) ?? [];
    bucket.push({
      id: dedupeKey,
      name: row.variantName ?? row.productName ?? `Varianta ${row.variantId}`,
      thumbnail: row.image ?? "",
      variantId: String(row.variantId),
    });
    wishlistByUserId.set(userId, bucket);
  });

  const cartByUserId = new Map<string, CartItem[]>();
  const seenCartItems = new Set<string>();
  cartRows.forEach((row) => {
    const dedupeKey = `${row.userId}:${row.cartItemId}`;
    if (seenCartItems.has(dedupeKey)) return;
    seenCartItems.add(dedupeKey);

    const bucket = cartByUserId.get(row.userId) ?? [];
    bucket.push({
      id: String(row.cartItemId),
      name: row.variantName ?? row.productName ?? `Varianta ${row.variantId}`,
      qty: row.qty,
      price: "-",
      variantId: String(row.variantId),
    });
    cartByUserId.set(row.userId, bucket);
  });

  return { addressesByUserId, wishlistByUserId, cartByUserId };
};

const getOrdersForUsers = async (
  userIds: string[],
  options?: { maxOrdersPerUser?: number },
): Promise<AdminOrder[]> => {
  if (userIds.length === 0) {
    return [];
  }

  const maxOrdersPerUser = options?.maxOrdersPerUser;
  const hasPerUserLimit =
    typeof maxOrdersPerUser === "number" && Number.isFinite(maxOrdersPerUser) && maxOrdersPerUser > 0;
  const orderRows: OrderBaseRow[] = hasPerUserLimit
    ? (
        await pool.query<OrderBaseRow>(
          `
            with ranked_orders as (
              select
                c.id,
                c.user_id as "userId",
                c.email_vizitator as "emailVizitator",
                c.telefon,
                c.este_guest as "esteGuest",
                c.subtotal::text as subtotal,
                c.taxa::text as taxa,
                c.discount::text as discount,
                c.total::text as total,
                c.status::text as status,
                c.created_at::text as "createdAt",
                c.adresa_id as "adresaId",
                row_number() over (
                  partition by c.user_id
                  order by c.created_at desc
                ) as rn
              from comenzi c
              where c.user_id = any($1::text[])
            )
            select
              id,
              "userId",
              "emailVizitator",
              telefon,
              "esteGuest",
              subtotal,
              taxa,
              discount,
              total,
              status,
              "createdAt",
              "adresaId"
            from ranked_orders
            where rn <= $2::int
            order by "createdAt" desc
          `,
          [userIds, Math.trunc(maxOrdersPerUser)],
        )
      ).rows
    : await db
        .select({
          id: comenzi.id,
          userId: comenzi.userId,
          emailVizitator: comenzi.emailVizitator,
          telefon: comenzi.telefon,
          esteGuest: comenzi.esteGuest,
          subtotal: comenzi.subtotal,
          taxa: comenzi.taxa,
          discount: comenzi.discount,
          total: comenzi.total,
          status: comenzi.status,
          createdAt: comenzi.createdAt,
          adresaId: comenzi.adresaId,
        })
        .from(comenzi)
        .where(inArray(comenzi.userId, userIds))
        .orderBy(desc(comenzi.createdAt));

  if (orderRows.length === 0) {
    return [];
  }

  const orderIds = orderRows.map((row) => row.id);
  const addressIds = Array.from(new Set(orderRows.map((row) => row.adresaId)));

  const [addressRows, paymentRows, orderItemRows] = await Promise.all([
    db
      .select({
        id: adrese.id,
        strada: adrese.strada,
        oras: adrese.oras,
        regiune: adrese.regiune,
        codPostal: adrese.codPostal,
        tara: adrese.tara,
      })
      .from(adrese)
      .where(inArray(adrese.id, addressIds)),
    db
      .select({
        id: plati.id,
        comandaId: plati.comandaId,
        metoda: plati.metoda,
        status: plati.status,
        valoare: plati.valoare,
        createdAt: plati.createdAt,
        raspunsRaw: plati.raspunsRaw,
      })
      .from(plati)
      .where(inArray(plati.comandaId, orderIds))
      .orderBy(desc(plati.createdAt)),
    db
      .select({
        id: itemeComanda.id,
        comandaId: itemeComanda.comandaId,
        variantaProdusId: itemeComanda.variantaProdusId,
        cantitate: itemeComanda.cantitate,
        pretUnitar: itemeComanda.pretUnitar,
        numeProdusSnapshot: itemeComanda.numeProdusSnapshot,
        skuProdusSnapshot: itemeComanda.skuProdusSnapshot,
        productId: produse.id,
        productSlug: produse.slug,
        productName: produse.nume,
        variantSlug: varianteProduse.slug,
        variantSku: varianteProduse.sku,
        variantImage: imaginiProduse.url,
      })
      .from(itemeComanda)
      .leftJoin(
        varianteProduse,
        eq(varianteProduse.id, itemeComanda.variantaProdusId),
      )
      .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
      .leftJoin(
        imaginiProduse,
        eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
      )
      .where(inArray(itemeComanda.comandaId, orderIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
  ]);

  const addressById = new Map(
    addressRows.map((row) => [
      row.id,
      {
        id: row.id,
        strada: row.strada,
        oras: row.oras,
        regiune: row.regiune,
        codPostal: row.codPostal,
        tara: row.tara,
      },
    ]),
  );

  const paymentsByOrderId = new Map<number, AdminOrder["plati"]>();
  paymentRows.forEach((row) => {
    const bucket = paymentsByOrderId.get(row.comandaId) ?? [];
    bucket.push({
      id: row.id,
      metoda: row.metoda,
      status: normalizePaymentStatus(row.status),
      valoare: row.valoare ? String(row.valoare) : null,
      createdAt: toIso(row.createdAt),
      raspunsRaw: row.raspunsRaw,
    });
    paymentsByOrderId.set(row.comandaId, bucket);
  });

  const itemsByOrderId = new Map<number, OrderItem[]>();
  const seenOrderItems = new Set<string>();
  orderItemRows.forEach((row) => {
    const dedupeKey = `${row.comandaId}:${row.id}`;
    if (seenOrderItems.has(dedupeKey)) return;
    seenOrderItems.add(dedupeKey);

    const bucket = itemsByOrderId.get(row.comandaId) ?? [];
    bucket.push({
      id: row.id,
      variantaProdusId: row.variantaProdusId,
      cantitate: row.cantitate,
      pretUnitar: String(row.pretUnitar),
      numeProdusSnapshot: row.numeProdusSnapshot,
      skuProdusSnapshot: row.skuProdusSnapshot,
      produs:
        row.productId && row.productSlug
          ? {
              id: row.productId,
              slug: row.productSlug,
              nume: row.productName ?? row.numeProdusSnapshot,
            }
          : undefined,
      varianta: row.variantSlug
        ? {
            id: row.variantaProdusId,
            slug: row.variantSlug,
            sku: row.variantSku,
            imagine: row.variantImage,
          }
        : undefined,
    });
    itemsByOrderId.set(row.comandaId, bucket);
  });

  return orderRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    emailVizitator: row.emailVizitator,
    telefon: row.telefon,
    esteGuest: row.esteGuest ?? false,
    subtotal: row.subtotal ? String(row.subtotal) : null,
    taxa: row.taxa ? String(row.taxa) : null,
    discount: row.discount ? String(row.discount) : null,
    total: row.total ? String(row.total) : null,
    status: normalizeOrderStatus(row.status),
    createdAt: toIso(row.createdAt),
    items: itemsByOrderId.get(row.id) ?? [],
    adresa: addressById.get(row.adresaId) ?? null,
    plati: paymentsByOrderId.get(row.id) ?? [],
    livrare: null,
  }));
};

export const getAdminUsersPageDataPaginated = async ({
  page = 1,
  pageSize = 10,
  q,
  role,
}: {
  page?: number;
  pageSize?: number;
  q?: string;
  role?: string;
} = {}): Promise<PaginatedUsersData> => {
  const input = parseOrThrow(paginationInputSchema, { page, pageSize, q, role });
  const usersTable = await resolveUsersTable();
  if (!usersTable) {
    return {
      users: [],
      orders: [],
      pagination: {
        page: 1,
        pageSize: Math.max(
          1,
          Math.min(ADMIN_PAGE_SIZE, Math.trunc(input.pageSize ?? 10)),
        ),
        totalItems: 0,
        totalPages: 1,
      },
    };
  }

  const raw = await queryUsersTable(usersTable.schemaName, usersTable.tableName, {
    page: input.page,
    pageSize: input.pageSize,
    withTotal: true,
    q: input.q,
    role: input.role,
  });
  const pagination = buildPaginationMeta({
    page: input.page,
    pageSize: input.pageSize,
    totalItems: raw.totalItems,
  });

  const userIds = raw.rows.map((user) => user.id);
  const [{ addressesByUserId, wishlistByUserId, cartByUserId }, orders] =
    await Promise.all([
      getUserRelations(userIds),
      getOrdersForUsers(userIds, {
        maxOrdersPerUser: USERS_LIST_MAX_ORDERS_PER_USER,
      }),
    ]);

  const users: AdminUser[] = raw.rows.map((row) => ({
    id: row.id,
    email: row.email ?? "",
    name: row.name ?? undefined,
    role: normalizeRole(row.role),
    banned: row.banned ?? false,
    emailVerified: row.email_verified ?? false,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at ?? row.created_at),
    lastLogin: toOptionalIso(row.last_login),
    addresses: addressesByUserId.get(row.id) ?? [],
    wishlist: wishlistByUserId.get(row.id) ?? [],
    cart: cartByUserId.get(row.id) ?? [],
  }));

  return {
    users,
    orders,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
    },
  };
};

export const getAdminUserDetailsData = async (userId: string) => {
  const normalizedUserId = parseOrThrow(userIdSchema, userId);
  if (!normalizedUserId) {
    return { user: null, orders: [] };
  }

  const rawUser = await getUserByIdRow(normalizedUserId);
  if (!rawUser) {
    return { user: null, orders: [] };
  }

  const [{ addressesByUserId, wishlistByUserId, cartByUserId }, orders] =
    await Promise.all([
      getUserRelations([rawUser.id]),
      getOrdersForUsers([rawUser.id]),
    ]);

  const user: AdminUser = {
    id: rawUser.id,
    email: rawUser.email ?? "",
    name: rawUser.name ?? undefined,
    role: normalizeRole(rawUser.role),
    banned: rawUser.banned ?? false,
    emailVerified: rawUser.email_verified ?? false,
    createdAt: toIso(rawUser.created_at),
    updatedAt: toIso(rawUser.updated_at ?? rawUser.created_at),
    lastLogin: toOptionalIso(rawUser.last_login),
    addresses: addressesByUserId.get(rawUser.id) ?? [],
    wishlist: wishlistByUserId.get(rawUser.id) ?? [],
    cart: cartByUserId.get(rawUser.id) ?? [],
  };

  return {
    user,
    orders,
  };
};

export const setAdminUserRole = async (payload: {
  userId: string;
  role: "admin" | "user";
  updatedBy?: string | null;
}) => {
  const normalizedUserId = payload.userId.trim();
  const existingUser = await getUserByIdRow(normalizedUserId);
  if (!existingUser) {
    throw new Error("Utilizatorul nu a fost gasit.");
  }

  const updated = await upsertUserSecurityState({
    userId: normalizedUserId,
    role: payload.role,
    updatedBy: payload.updatedBy,
  });

  // Invalidate sessions after role change so the user must re-authenticate
  // with the new privilege level.
  await invalidateUserSessions(
    normalizedUserId,
    `role_changed_to_${payload.role}`,
  );

  return {
    id: updated.userId,
    role: updated.role,
  };
};

export const setAdminUserBanned = async (payload: {
  userId: string;
  banned: boolean;
  updatedBy?: string | null;
}) => {
  const input = parseOrThrow(setBannedInputSchema, payload);
  const normalizedUserId = input.userId;

  const existingUser = await getUserByIdRow(normalizedUserId);
  if (!existingUser) {
    throw new Error("Utilizatorul nu a fost gasit.");
  }

  const updated = await setUserSecurityBanState({
    userId: normalizedUserId,
    banned: input.banned,
    updatedBy: payload.updatedBy,
  });

  if (input.banned) {
    // Immediately terminate all sessions for the banned user.
    await invalidateUserSessions(normalizedUserId, "user_banned");
  } else {
    // User was unbanned — remove from the in-process blocklist so they
    // can sign in again immediately.
    unblockUserSessions(normalizedUserId);
  }

  return {
    id: updated.userId,
    banned: updated.banned,
  };
};
