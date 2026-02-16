import { and, desc, eq, inArray } from "drizzle-orm";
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
  DeliveryStatus,
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from "@/components/admin/orders/types";
import type {
  AdminUser,
  CartItem,
  UserAddress,
  UserRole,
  WishlistItem,
} from "@/components/admin/users/types";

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

const quoteIdentifier = (value: string) => `"${value.replaceAll('"', '""')}"`;

const splitTableName = (value: string) => {
  if (value.includes(".")) {
    const [schemaName, tableName] = value.split(".", 2);
    return { schemaName, tableName };
  }

  return { schemaName: "public", tableName: value };
};

const toIso = (value?: string | null) => {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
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

const resolveUsersTable = async (): Promise<UsersTableRef | null> => {
  const configuredUsersTable = process.env.NEON_USERS_TABLE?.trim();
  if (configuredUsersTable) {
    const existsResult = await pool.query<{ exists: boolean }>(
      "select to_regclass($1) is not null as exists",
      [configuredUsersTable],
    );
    if (existsResult.rows[0]?.exists) {
      return splitTableName(configuredUsersTable);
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
  if (!tableName) return null;

  return splitTableName(tableName);
};

const getUsersTableRows = async (): Promise<NeonUserRow[]> => {
  const usersTable = await resolveUsersTable();
  if (!usersTable) return [];
  return queryUsersTable(usersTable.schemaName, usersTable.tableName);
};

const queryUsersTable = async (
  schemaName: string,
  baseTableName: string,
): Promise<NeonUserRow[]> => {
  const columnsResult = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [schemaName, baseTableName],
  );
  const columns = new Set(columnsResult.rows.map((row) => row.column_name));
  const has = (columnName: string) => columns.has(columnName);

  if (!has("id")) {
    return [];
  }

  const idExpr = "u.id::text";
  const emailExpr = has("email")
    ? "u.email::text"
    : has("raw_json")
      ? "nullif(u.raw_json->>'email', '')"
      : "null";
  const nameExpr = has("name")
    ? "nullif(u.name::text, '')"
    : has("raw_json")
      ? "nullif(u.raw_json->>'name', '')"
      : "null";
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
  const emailVerifiedExpr = has("email_verified")
    ? "coalesce(u.email_verified::boolean, false)"
    : has("raw_json")
      ? "coalesce((u.raw_json->>'email_verified')::boolean, false)"
      : "false";
  const createdAtExpr = has("created_at") ? "u.created_at" : "now()";
  const updatedAtExpr = has("updated_at") ? "u.updated_at" : createdAtExpr;
  const lastLoginExpr = has("last_sign_in_at")
    ? "u.last_sign_in_at"
    : has("last_login_at")
      ? "u.last_login_at"
      : "null";
  const whereClause = has("deleted_at") ? "where u.deleted_at is null" : "";
  const orderByClause = has("created_at")
    ? "order by u.created_at desc"
    : "order by u.id";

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
    ${whereClause}
    ${orderByClause}
  `;

  const rowsResult = await pool.query<NeonUserRow>(queryText);
  return rowsResult.rows.filter((row) => Boolean(row.email));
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

const normalizeOrderStatus = (value?: string | null): OrderStatus => {
  if (
    value === "in_asteptare" ||
    value === "platita" ||
    value === "in_livrare" ||
    value === "finalizata" ||
    value === "anulata" ||
    value === "in_retur"
  ) {
    return value;
  }
  return "in_asteptare";
};

const normalizePaymentStatus = (value?: string | null): PaymentStatus | null => {
  if (value === "initiata" || value === "reusita" || value === "esuat") {
    return value;
  }
  return null;
};

const normalizeDeliveryStatus = (value?: string | null): DeliveryStatus | null => {
  if (
    value === "pregatire" ||
    value === "expediata" ||
    value === "livrata" ||
    value === "retur"
  ) {
    return value;
  }
  return null;
};

const getOrdersForUsers = async (userIds: string[]): Promise<AdminOrder[]> => {
  if (userIds.length === 0) {
    return [];
  }

  const orderRows = await db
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

export const getAdminUsersPageData = async (): Promise<{
  users: AdminUser[];
  orders: AdminOrder[];
}> => {
  const rawUsers = await getUsersTableRows();
  const userIds = rawUsers.map((user) => user.id);

  const [{ addressesByUserId, wishlistByUserId, cartByUserId }, orders] =
    await Promise.all([getUserRelations(userIds), getOrdersForUsers(userIds)]);

  const users: AdminUser[] = rawUsers.map((row) => {
    const createdAt = toIso(row.created_at);
    const updatedAt = toIso(row.updated_at ?? row.created_at);

    return {
      id: row.id,
      email: row.email ?? "",
      name: row.name ?? undefined,
      role: normalizeRole(row.role),
      banned: row.banned ?? false,
      emailVerified: row.email_verified ?? false,
      createdAt,
      updatedAt,
      lastLogin: toOptionalIso(row.last_login),
      addresses: addressesByUserId.get(row.id) ?? [],
      wishlist: wishlistByUserId.get(row.id) ?? [],
      cart: cartByUserId.get(row.id) ?? [],
    };
  });

  return { users, orders };
};

export const getAdminUserDetailsData = async (userId: string) => {
  const { users, orders } = await getAdminUsersPageData();
  const normalizedUserId = userId.trim().toLowerCase();
  const user =
    users.find((candidate) => candidate.id.toLowerCase() === normalizedUserId) ??
    null;

  return {
    user,
    orders: orders.filter(
      (order) => order.userId?.toLowerCase() === normalizedUserId,
    ),
  };
};

export const setAdminUserBanned = async (payload: {
  userId: string;
  banned: boolean;
}) => {
  const normalizedUserId = payload.userId.trim();
  if (!normalizedUserId) {
    throw new Error("ID utilizator invalid.");
  }

  const usersTable = await resolveUsersTable();
  if (!usersTable) {
    throw new Error("Nu am gasit tabelul de utilizatori Neon.");
  }

  const columnsResult = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [usersTable.schemaName, usersTable.tableName],
  );
  const columns = new Set(columnsResult.rows.map((row) => row.column_name));
  const hasColumn = (columnName: string) => columns.has(columnName);

  if (!hasColumn("id")) {
    throw new Error("Tabelul de utilizatori nu contine coloana id.");
  }

  const setClauses: string[] = [];
  let bannedSelectExpr = "false";

  if (hasColumn("banned")) {
    setClauses.push("banned = $1::boolean");
    bannedSelectExpr = "coalesce(banned::boolean, false)";
  } else if (hasColumn("raw_json")) {
    setClauses.push(
      "raw_json = jsonb_set(coalesce(raw_json, '{}'::jsonb), '{banned}', to_jsonb($1::boolean), true)",
    );
    bannedSelectExpr = "coalesce((raw_json->>'banned')::boolean, false)";
  } else {
    throw new Error(
      "Nu pot actualiza statusul de blocare: lipseste coloana banned/raw_json.",
    );
  }

  if (hasColumn("updated_at")) {
    setClauses.push("updated_at = now()");
  }

  const deletedFilter = hasColumn("deleted_at") ? "and deleted_at is null" : "";

  const queryText = `
    update ${quoteIdentifier(usersTable.schemaName)}.${quoteIdentifier(usersTable.tableName)}
    set ${setClauses.join(", ")}
    where id::text = $2
      ${deletedFilter}
    returning id::text as id, ${bannedSelectExpr} as banned
  `;

  const result = await pool.query<{ id: string; banned: boolean }>(queryText, [
    payload.banned,
    normalizedUserId,
  ]);

  if (result.rowCount === 0) {
    throw new Error("Utilizatorul nu a fost gasit.");
  }

  return result.rows[0];
};
