import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, pool } from "@/lib/db";
import {
  adrese,
  comenzi,
  imaginiProduse,
  itemeComanda,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import {
  getUserGameRewards,
  type UserGameReward,
} from "@/features/game/server";
import { normalizeOrderStatus, parseOrThrow, toIso } from "@/lib/utils/normalizers";

type UsersTableRef = {
  schemaName: string;
  tableName: string;
};

const USERS_TABLE_CACHE_TTL_MS = 5 * 60 * 1000;
let usersTableCache: { value: UsersTableRef | null; expiresAt: number } | null = null;
const usersColumnsCache = new Map<string, { value: Set<string>; expiresAt: number }>();
const NON_SPEND_ORDER_STATUSES = new Set(["anulata", "in_retur"]);

const quoteIdentifier = (value: string) => `"${value.replaceAll('"', '""')}"`;

const splitTableName = (value: string) => {
  if (value.includes(".")) {
    const [schemaName, tableName] = value.split(".", 2);
    return { schemaName, tableName };
  }

  return { schemaName: "public", tableName: value };
};

const normalizeNullableString = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const resolveUsersTable = async (): Promise<UsersTableRef | null> => {
  const now = Date.now();
  if (usersTableCache && usersTableCache.expiresAt > now) {
    return usersTableCache.value;
  }

  const configured = process.env.NEON_USERS_TABLE?.trim();
  if (configured) {
    const existsResult = await pool.query<{ exists: boolean }>(
      "select to_regclass($1) is not null as exists",
      [configured],
    );

    if (existsResult.rows[0]?.exists) {
      const resolved = splitTableName(configured);
      usersTableCache = { value: resolved, expiresAt: now + USERS_TABLE_CACHE_TTL_MS };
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

  const resolved = tableResult.rows[0]?.table_name
    ? splitTableName(tableResult.rows[0].table_name)
    : null;

  usersTableCache = { value: resolved, expiresAt: now + USERS_TABLE_CACHE_TTL_MS };
  return resolved;
};

const getUsersTableColumns = async (schemaName: string, tableName: string) => {
  const cacheKey = `${schemaName}.${tableName}`;
  const now = Date.now();
  const cached = usersColumnsCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const result = await pool.query<{ column_name: string }>(
    `
      select column_name
      from information_schema.columns
      where table_schema = $1 and table_name = $2
    `,
    [schemaName, tableName],
  );

  const value = new Set(result.rows.map((row) => row.column_name));
  usersColumnsCache.set(cacheKey, { value, expiresAt: now + USERS_TABLE_CACHE_TTL_MS });
  return value;
};

export type AccountAddress = {
  id: number;
  label: string | null;
  numeDestinatar: string | null;
  telefon: string | null;
  oras: string;
  strada: string;
  regiune: string | null;
  codPostal: string | null;
  tara: string | null;
  esteDefault: boolean;
};

export type AccountOrder = {
  id: number;
  status: ReturnType<typeof normalizeOrderStatus>;
  total: string | null;
  createdAt: string;
  itemsCount: number;
  addressSummary: string;
  items: Array<{
    id: number;
    name: string;
    quantity: number;
    unitPrice: string;
    productSlug: string | null;
    image: string | null;
  }>;
};

export type AccountData = {
  user: {
    id: string;
    email: string | null;
    name: string | null;
    createdAt: string | null;
  };
  stats: {
    ordersCount: number;
    addressesCount: number;
    totalSpent: string;
    activeRewardsCount: number;
  };
  addresses: AccountAddress[];
  orders: AccountOrder[];
  rewards: UserGameReward[];
};

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Numele trebuie sa aiba cel putin 2 caractere.")
    .max(120, "Numele este prea lung."),
});

const addressInputSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().max(100).nullable().optional(),
  numeDestinatar: z.string().trim().max(255).nullable().optional(),
  telefon: z.string().trim().max(20).nullable().optional(),
  oras: z.string().trim().min(1, "Orasul este obligatoriu.").max(100),
  strada: z.string().trim().min(1, "Strada este obligatorie.").max(255),
  regiune: z.string().trim().max(100).nullable().optional(),
  codPostal: z.string().trim().max(20).nullable().optional(),
  tara: z.string().trim().min(2).max(100).default("MD"),
  esteDefault: z.boolean().optional(),
});

const addressIdSchema = z.object({
  addressId: z.number().int().positive("Adresa este invalida."),
});

const buildAddressSummary = (address: {
  strada: string;
  oras: string;
  regiune: string | null;
  codPostal: string | null;
  tara: string | null;
}) =>
  [address.strada, address.oras, address.regiune, address.codPostal, address.tara]
    .filter(Boolean)
    .join(", ");

export const getAccountData = async (userId: string): Promise<AccountData | null> => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return null;

  const user = await getNeonUserById(normalizedUserId);
  if (!user) return null;

  const [addressRows, orderRows, rewards] = await Promise.all([
    db
      .select({
        id: adrese.id,
        label: adrese.label,
        numeDestinatar: adrese.numeDestinatar,
        telefon: adrese.telefon,
        oras: adrese.oras,
        strada: adrese.strada,
        regiune: adrese.regiune,
        codPostal: adrese.codPostal,
        tara: adrese.tara,
        esteDefault: adrese.esteDefault,
      })
      .from(adrese)
      .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")))
      .orderBy(desc(adrese.esteDefault), desc(adrese.createdAt)),
    db
      .select({
        id: comenzi.id,
        status: comenzi.status,
        total: comenzi.total,
        createdAt: comenzi.createdAt,
        strada: adrese.strada,
        oras: adrese.oras,
        regiune: adrese.regiune,
        codPostal: adrese.codPostal,
        tara: adrese.tara,
      })
      .from(comenzi)
      .innerJoin(adrese, eq(adrese.id, comenzi.adresaId))
      .where(eq(comenzi.userId, normalizedUserId))
      .orderBy(desc(comenzi.createdAt)),
    getUserGameRewards(normalizedUserId),
  ]);

  const now = Date.now();
  const activeRewardsCount = rewards.filter(
    (r) => r.status === "activ" && new Date(r.expiraLa).getTime() >= now,
  ).length;

  const orderIds = orderRows.map((row) => row.id);
  const orderItems =
    orderIds.length > 0
      ? await db
          .select({
            id: itemeComanda.id,
            orderId: itemeComanda.comandaId,
            name: itemeComanda.numeProdusSnapshot,
            quantity: itemeComanda.cantitate,
            unitPrice: itemeComanda.pretUnitar,
            productSlug: produse.slug,
            image: imaginiProduse.url,
          })
          .from(itemeComanda)
          .leftJoin(varianteProduse, eq(varianteProduse.id, itemeComanda.variantaProdusId))
          .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
          .leftJoin(
            imaginiProduse,
            and(
              eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
              eq(imaginiProduse.estePrincipala, true),
            ),
          )
          .where(inArray(itemeComanda.comandaId, orderIds))
      : [];

  const itemsByOrderId = new Map<number, AccountOrder["items"]>();
  orderItems.forEach((row) => {
    const bucket = itemsByOrderId.get(row.orderId) ?? [];
    bucket.push({
      id: row.id,
      name: row.name,
      quantity: row.quantity,
      unitPrice: String(row.unitPrice),
      productSlug: row.productSlug,
      image: row.image,
    });
    itemsByOrderId.set(row.orderId, bucket);
  });

  const orders: AccountOrder[] = orderRows.map((row) => {
    const items = itemsByOrderId.get(row.id) ?? [];
    return {
      id: row.id,
      status: normalizeOrderStatus(row.status),
      total: row.total ? String(row.total) : null,
      createdAt: toIso(row.createdAt),
      itemsCount: items.reduce((acc, item) => acc + item.quantity, 0),
      addressSummary: buildAddressSummary({
        strada: row.strada,
        oras: row.oras,
        regiune: row.regiune,
        codPostal: row.codPostal,
        tara: row.tara,
      }),
      items,
    };
  });

  const totalSpent = orders.reduce(
    (sum, order) =>
      NON_SPEND_ORDER_STATUSES.has(order.status)
        ? sum
        : sum + Number(order.total ?? 0),
    0,
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    },
    stats: {
      ordersCount: orders.length,
      addressesCount: addressRows.length,
      totalSpent: totalSpent.toFixed(2),
      activeRewardsCount,
    },
    addresses: addressRows,
    orders,
    rewards,
  };
};

export const updateAccountProfile = async (userId: string, payload: { name: string }) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  const input = parseOrThrow(updateProfileSchema, payload);
  const usersTable = await resolveUsersTable();
  if (!usersTable) {
    throw new Error("Nu am gasit tabelul de utilizatori.");
  }

  const columns = await getUsersTableColumns(usersTable.schemaName, usersTable.tableName);
  const hasColumn = (column: string) => columns.has(column);
  if (!hasColumn("id")) {
    throw new Error("Tabelul de utilizatori nu contine coloana id.");
  }

  const setClauses: string[] = [];
  if (hasColumn("name")) {
    setClauses.push("name = $1");
  } else if (hasColumn("raw_json")) {
    setClauses.push(
      "raw_json = jsonb_set(coalesce(raw_json, '{}'::jsonb), '{name}', to_jsonb($1::text), true)",
    );
  } else {
    throw new Error("Nu pot actualiza numele pentru acest provider.");
  }

  if (hasColumn("updated_at")) {
    setClauses.push("updated_at = now()");
  }

  const deletedFilter = hasColumn("deleted_at") ? "and deleted_at is null" : "";
  const result = await pool.query(
    `
      update ${quoteIdentifier(usersTable.schemaName)}.${quoteIdentifier(usersTable.tableName)}
      set ${setClauses.join(", ")}
      where lower(id::text) = lower($2)
      ${deletedFilter}
    `,
    [input.name, normalizedUserId],
  );

  if (result.rowCount === 0) {
    throw new Error("Utilizatorul nu a fost gasit.");
  }
};

export const saveAccountAddress = async (
  userId: string,
  payload: {
    id?: number;
    label?: string | null;
    numeDestinatar?: string | null;
    telefon?: string | null;
    oras: string;
    strada: string;
    regiune?: string | null;
    codPostal?: string | null;
    tara?: string | null;
    esteDefault?: boolean;
  },
) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  const input = parseOrThrow(addressInputSchema, payload);

  await db.transaction(async (tx) => {
    const existingAddresses = await tx
      .select({ id: adrese.id })
      .from(adrese)
      .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")));

    const shouldBecomeDefault =
      input.esteDefault === true || (existingAddresses.length === 0 && !input.id);

    if (input.id) {
      const existing = await tx
        .select({ id: adrese.id })
        .from(adrese)
        .where(
          and(
            eq(adrese.id, input.id),
            eq(adrese.userId, normalizedUserId),
            eq(adrese.tip, "user"),
          ),
        )
        .limit(1);

      if (!existing[0]) {
        throw new Error("Adresa nu a fost gasita.");
      }

      if (shouldBecomeDefault) {
        await tx
          .update(adrese)
          .set({ esteDefault: false })
          .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")));
      }

      await tx
        .update(adrese)
        .set({
          label: normalizeNullableString(input.label),
          numeDestinatar: normalizeNullableString(input.numeDestinatar),
          telefon: normalizeNullableString(input.telefon),
          oras: input.oras,
          strada: input.strada,
          regiune: normalizeNullableString(input.regiune),
          codPostal: normalizeNullableString(input.codPostal),
          tara: input.tara,
          esteDefault: shouldBecomeDefault,
        })
        .where(eq(adrese.id, input.id));
      return;
    }

    if (shouldBecomeDefault) {
      await tx
        .update(adrese)
        .set({ esteDefault: false })
        .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")));
    }

    await tx.insert(adrese).values({
      userId: normalizedUserId,
      tip: "user",
      label: normalizeNullableString(input.label),
      numeDestinatar: normalizeNullableString(input.numeDestinatar),
      telefon: normalizeNullableString(input.telefon),
      oras: input.oras,
      strada: input.strada,
      regiune: normalizeNullableString(input.regiune),
      codPostal: normalizeNullableString(input.codPostal),
      tara: input.tara,
      esteDefault: shouldBecomeDefault,
    });
  });
};

export const deleteAccountAddress = async (
  userId: string,
  payload: { addressId: number },
) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  const input = parseOrThrow(addressIdSchema, payload);

  await db.transaction(async (tx) => {
    const currentAddress = await tx
      .select({ id: adrese.id, esteDefault: adrese.esteDefault })
      .from(adrese)
      .where(
        and(
          eq(adrese.id, input.addressId),
          eq(adrese.userId, normalizedUserId),
          eq(adrese.tip, "user"),
        ),
      )
      .limit(1);

    if (!currentAddress[0]) {
      throw new Error("Adresa nu a fost gasita.");
    }

    await tx.delete(adrese).where(eq(adrese.id, input.addressId));

    if (currentAddress[0].esteDefault) {
      const nextAddress = await tx
        .select({ id: adrese.id })
        .from(adrese)
        .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")))
        .orderBy(desc(adrese.createdAt))
        .limit(1);

      if (nextAddress[0]) {
        await tx
          .update(adrese)
          .set({ esteDefault: true })
          .where(eq(adrese.id, nextAddress[0].id));
      }
    }
  });
};

export const deleteAccount = async (userId: string) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  // 1. Anonymize PII in historical order delivery address snapshots.
  //    Orders are retained for legal/tax compliance (5 years) but PII is
  //    scrubbed so the right to erasure is satisfied.
  const userOrders = await db
    .select({ id: comenzi.id, adresaId: comenzi.adresaId })
    .from(comenzi)
    .where(eq(comenzi.userId, normalizedUserId));

  if (userOrders.length > 0) {
    const snapshotAddressIds = userOrders.map((o) => o.adresaId);

    // Anonymize delivery address snapshots (name, phone)
    await db
      .update(adrese)
      .set({
        numeDestinatar: "[sters]",
        telefon: null,
      })
      .where(inArray(adrese.id, snapshotAddressIds));

    // Anonymize PII on orders themselves (email, phone, userId).
    // The guest_consistency CHECK requires (este_guest=true AND emailVizitator IS NOT NULL)
    // when userId is nullified, so we mark the order as guest with a placeholder email.
    const orderIds = userOrders.map((o) => o.id);
    await db
      .update(comenzi)
      .set({
        esteGuest: true,
        emailVizitator: `deleted_${normalizedUserId.slice(0, 8)}@deleted.invalid`,
        telefon: null,
        userId: null,
        checkoutOwnerId: null,
      })
      .where(inArray(comenzi.id, orderIds));
  }

  // 2. Delete all user addresses from our database
  await db
    .delete(adrese)
    .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")));

  // 3. Anonymize the user record in the auth users table (GDPR right to erasure)
  const usersTable = await resolveUsersTable();
  if (usersTable) {
    const columns = await getUsersTableColumns(usersTable.schemaName, usersTable.tableName);
    const has = (col: string) => columns.has(col);

    const setClauses: string[] = [];

    if (has("deleted_at")) {
      setClauses.push("deleted_at = now()");
    }
    if (has("name")) {
      setClauses.push(`name = 'Cont sters ' || substr(lower(id::text), 1, 8)`);
    }
    if (has("email")) {
      setClauses.push(`email = 'deleted_' || lower(id::text) || '@deleted.invalid'`);
    } else if (has("raw_json")) {
      setClauses.push(`raw_json = (coalesce(raw_json, '{}'::jsonb) - 'name' - 'email')`);
    }
    if (has("updated_at")) {
      setClauses.push("updated_at = now()");
    }

    if (setClauses.length > 0) {
      await pool.query(
        `
          update ${quoteIdentifier(usersTable.schemaName)}.${quoteIdentifier(usersTable.tableName)}
          set ${setClauses.join(", ")}
          where lower(id::text) = lower($1)
        `,
        [normalizedUserId],
      );
    }
  }
};

export const setDefaultAccountAddress = async (
  userId: string,
  payload: { addressId: number },
) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  const input = parseOrThrow(addressIdSchema, payload);

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: adrese.id })
      .from(adrese)
      .where(
        and(
          eq(adrese.id, input.addressId),
          eq(adrese.userId, normalizedUserId),
          eq(adrese.tip, "user"),
        ),
      )
      .limit(1);

    if (!existing[0]) {
      throw new Error("Adresa nu a fost gasita.");
    }

    await tx
      .update(adrese)
      .set({ esteDefault: false })
      .where(and(eq(adrese.userId, normalizedUserId), eq(adrese.tip, "user")));

    await tx
      .update(adrese)
      .set({ esteDefault: true })
      .where(eq(adrese.id, input.addressId));
  });
};
