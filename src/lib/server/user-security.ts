import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { userSecurityState } from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";

export type AppUserRole = "admin" | "user";

export type UserSecurityRecord = {
  userId: string;
  role: AppUserRole;
  banned: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
};

const normalizeRole = (value?: string | null): AppUserRole =>
  value?.toLowerCase() === "admin" ? "admin" : "user";

const mapRow = (
  row:
    | {
        userId: string;
        role: string;
        banned: boolean;
        createdAt: string | null;
        updatedAt: string | null;
        updatedBy: string | null;
      }
    | undefined,
  userId: string,
): UserSecurityRecord => ({
  userId,
  role: normalizeRole(row?.role),
  banned: Boolean(row?.banned),
  createdAt: row?.createdAt ?? null,
  updatedAt: row?.updatedAt ?? null,
  updatedBy: row?.updatedBy ?? null,
});

export const getUserSecurityState = async (
  userId: string,
): Promise<UserSecurityRecord> => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("ID utilizator invalid.");
  }

  const [row] = await db
    .select({
      userId: userSecurityState.userId,
      role: userSecurityState.role,
      banned: userSecurityState.banned,
      createdAt: userSecurityState.createdAt,
      updatedAt: userSecurityState.updatedAt,
      updatedBy: userSecurityState.updatedBy,
    })
    .from(userSecurityState)
    .where(eq(userSecurityState.userId, normalizedUserId))
    .limit(1);

  return mapRow(row, normalizedUserId);
};

export const ensureUserSecurityState = async (
  userId: string,
  updatedBy = "ensure-user-security-state",
): Promise<UserSecurityRecord> => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("ID utilizator invalid.");
  }

  const [existingRow] = await db
    .select({
      userId: userSecurityState.userId,
      role: userSecurityState.role,
      banned: userSecurityState.banned,
      createdAt: userSecurityState.createdAt,
      updatedAt: userSecurityState.updatedAt,
      updatedBy: userSecurityState.updatedBy,
    })
    .from(userSecurityState)
    .where(eq(userSecurityState.userId, normalizedUserId))
    .limit(1);

  if (existingRow) {
    return mapRow(existingRow, normalizedUserId);
  }

  const authUser = await getNeonUserById(normalizedUserId);
  if (!authUser) {
    return mapRow(undefined, normalizedUserId);
  }

  return upsertUserSecurityState({
    userId: normalizedUserId,
    role: normalizeRole(authUser.role),
    banned: authUser.banned,
    updatedBy,
  });
};

export const getUserSecurityStateMap = async (userIds: string[]) => {
  const normalizedUserIds = Array.from(
    new Set(userIds.map((value) => value.trim()).filter(Boolean)),
  );
  if (normalizedUserIds.length === 0) {
    return new Map<string, UserSecurityRecord>();
  }

  const rows = await db
    .select({
      userId: userSecurityState.userId,
      role: userSecurityState.role,
      banned: userSecurityState.banned,
      createdAt: userSecurityState.createdAt,
      updatedAt: userSecurityState.updatedAt,
      updatedBy: userSecurityState.updatedBy,
    })
    .from(userSecurityState)
    .where(inArray(userSecurityState.userId, normalizedUserIds));

  const rowsByUserId = new Map(rows.map((row) => [row.userId, row]));
  return new Map(
    normalizedUserIds.map((currentUserId) => [
      currentUserId,
      mapRow(rowsByUserId.get(currentUserId), currentUserId),
    ]),
  );
};

export const upsertUserSecurityState = async (input: {
  userId: string;
  role?: AppUserRole;
  banned?: boolean;
  updatedBy?: string | null;
}) => {
  const normalizedUserId = input.userId.trim();
  if (!normalizedUserId) {
    throw new Error("ID utilizator invalid.");
  }

  const role = normalizeRole(input.role);
  const banned = Boolean(input.banned);
  const updatedBy = input.updatedBy?.trim() || null;

  const [row] = await db
    .insert(userSecurityState)
    .values({
      userId: normalizedUserId,
      role,
      banned,
      updatedBy,
    })
    .onConflictDoUpdate({
      target: userSecurityState.userId,
      set: {
        role,
        banned,
        updatedBy,
        updatedAt: sql`now()`,
      },
    })
    .returning({
      userId: userSecurityState.userId,
      role: userSecurityState.role,
      banned: userSecurityState.banned,
      createdAt: userSecurityState.createdAt,
      updatedAt: userSecurityState.updatedAt,
      updatedBy: userSecurityState.updatedBy,
    });

  return mapRow(row, normalizedUserId);
};

export const setUserSecurityBanState = async (input: {
  userId: string;
  banned: boolean;
  updatedBy?: string | null;
}) =>
  upsertUserSecurityState({
    userId: input.userId,
    banned: input.banned,
    updatedBy: input.updatedBy,
  });

export const countAdminSecurityUsers = async () => {
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(userSecurityState)
    .where(eq(userSecurityState.role, "admin"));

  return Number(row?.count ?? 0);
};
