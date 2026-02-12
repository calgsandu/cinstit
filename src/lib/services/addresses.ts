import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { adrese } from "@/lib/db/schema";

export type CreateAddressDTO = {
  oras: string;
  strada: string;
  regiune?: string | null;
  codPostal?: string | null;
  tara?: string | null;
  telefon?: string | null;
  numeDestinatar?: string | null;
  label?: string | null;
};

export type CheckoutDTO =
  | { userAddressId: number; address?: never }
  | { userAddressId?: never; address: CreateAddressDTO };

const normalizeAddress = (payload: CreateAddressDTO) => ({
  oras: payload.oras.trim(),
  strada: payload.strada.trim(),
  regiune: payload.regiune?.trim() || null,
  codPostal: payload.codPostal?.trim() || null,
  tara: payload.tara?.trim() || "MD",
  telefon: payload.telefon?.trim() || null,
  numeDestinatar: payload.numeDestinatar?.trim() || null,
  label: payload.label?.trim() || null,
});

const ensureAddressExists = async (addressId: number) => {
  const rows = await db
    .select()
    .from(adrese)
    .where(eq(adrese.id, addressId))
    .limit(1);
  return rows[0] ?? null;
};

export const cloneAddressToSnapshot = async ({
  addressId,
  userId,
}: {
  addressId: number;
  userId?: string | null;
}) => {
  const source = await ensureAddressExists(addressId);
  if (!source) {
    throw new Error("Adresa nu a fost gasita.");
  }
  if (source.tip !== "user") {
    throw new Error("Doar adresele de tip user pot fi clonate.");
  }
  if (userId && source.userId && source.userId !== userId) {
    throw new Error("Adresa nu apartine utilizatorului curent.");
  }

  const now = new Date().toISOString();
  const [created] = await db
    .insert(adrese)
    .values({
      userId: userId ?? source.userId,
      tip: "snapshot",
      label: source.label,
      numeDestinatar: source.numeDestinatar,
      telefon: source.telefon,
      oras: source.oras,
      strada: source.strada,
      regiune: source.regiune,
      codPostal: source.codPostal,
      tara: source.tara,
      esteDefault: false,
      sursaAdresaId: source.id,
      lockedAt: now,
    })
    .returning({ id: adrese.id });

  if (!created) {
    throw new Error("Nu s-a putut crea snapshot-ul adresei.");
  }

  return created.id;
};

export const createUserAddress = async ({
  userId,
  payload,
}: {
  userId: string;
  payload: CreateAddressDTO;
}) => {
  const normalized = normalizeAddress(payload);
  const [created] = await db
    .insert(adrese)
    .values({
      userId,
      tip: "user",
      label: normalized.label,
      numeDestinatar: normalized.numeDestinatar,
      telefon: normalized.telefon,
      oras: normalized.oras,
      strada: normalized.strada,
      regiune: normalized.regiune,
      codPostal: normalized.codPostal,
      tara: normalized.tara,
      esteDefault: false,
    })
    .returning({ id: adrese.id });

  if (!created) {
    throw new Error("Nu s-a putut crea adresa.");
  }

  return created.id;
};

export const createSnapshotAddress = async ({
  userId,
  payload,
}: {
  userId?: string | null;
  payload: CreateAddressDTO;
}) => {
  const normalized = normalizeAddress(payload);
  const now = new Date().toISOString();
  const [created] = await db
    .insert(adrese)
    .values({
      userId: userId ?? null,
      tip: "snapshot",
      label: normalized.label,
      numeDestinatar: normalized.numeDestinatar,
      telefon: normalized.telefon,
      oras: normalized.oras,
      strada: normalized.strada,
      regiune: normalized.regiune,
      codPostal: normalized.codPostal,
      tara: normalized.tara,
      esteDefault: false,
      lockedAt: now,
    })
    .returning({ id: adrese.id });

  if (!created) {
    throw new Error("Nu s-a putut crea snapshot-ul adresei.");
  }

  return created.id;
};

export const updateAddress = async ({
  addressId,
  userId,
  payload,
}: {
  addressId: number;
  userId?: string | null;
  payload: Partial<CreateAddressDTO> & { esteDefault?: boolean };
}) => {
  const address = await ensureAddressExists(addressId);
  if (!address) {
    throw new Error("Adresa nu a fost gasita.");
  }
  if (address.tip === "snapshot") {
    throw new Error("Snapshot-urile nu pot fi modificate.");
  }
  if (userId && address.userId && address.userId !== userId) {
    throw new Error("Adresa nu apartine utilizatorului curent.");
  }

  const normalized = payload.oras || payload.strada ? normalizeAddress({
    oras: payload.oras ?? address.oras,
    strada: payload.strada ?? address.strada,
    regiune: payload.regiune ?? address.regiune,
    codPostal: payload.codPostal ?? address.codPostal,
    tara: payload.tara ?? address.tara,
    telefon: payload.telefon ?? address.telefon,
    numeDestinatar: payload.numeDestinatar ?? address.numeDestinatar,
    label: payload.label ?? address.label,
  }) : null;

  await db
    .update(adrese)
    .set({
      label: normalized?.label ?? address.label,
      numeDestinatar: normalized?.numeDestinatar ?? address.numeDestinatar,
      telefon: normalized?.telefon ?? address.telefon,
      oras: normalized?.oras ?? address.oras,
      strada: normalized?.strada ?? address.strada,
      regiune: normalized?.regiune ?? address.regiune,
      codPostal: normalized?.codPostal ?? address.codPostal,
      tara: normalized?.tara ?? address.tara,
      esteDefault: payload.esteDefault ?? address.esteDefault,
    })
    .where(eq(adrese.id, addressId));
};

export const updateUserAddress = async ({
  userId,
  addressId,
  payload,
}: {
  userId: string;
  addressId: number;
  payload: Partial<CreateAddressDTO> & { esteDefault?: boolean };
}) => updateAddress({ userId, addressId, payload });
