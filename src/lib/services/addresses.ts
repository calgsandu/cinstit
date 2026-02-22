import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { adrese } from "@/lib/db/schema";
import { parseOrThrow } from "@/lib/utils/normalizers";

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

const requiredStringSchema = z.string().trim().min(1, "Camp obligatoriu.");
const citySchema = requiredStringSchema.max(100);
const streetSchema = requiredStringSchema.max(255);
const optionalTrimmedMaxSchema = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => {
      if (value === null) return undefined;
      const trimmed = value?.trim();
      return trimmed && trimmed.length > 0 ? trimmed : undefined;
    })
    .pipe(z.string().max(max).optional());
const optionalLabelSchema = optionalTrimmedMaxSchema(100);
const optionalRecipientSchema = optionalTrimmedMaxSchema(255);
const optionalPhoneSchema = optionalTrimmedMaxSchema(20);
const optionalRegionSchema = optionalTrimmedMaxSchema(100);
const optionalPostalCodeSchema = optionalTrimmedMaxSchema(20);
const optionalCountrySchema = optionalTrimmedMaxSchema(100);
const positiveIdSchema = z.coerce.number().int().positive("ID invalid.");
const optionalUserIdSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null) return undefined;
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

const createAddressSchema = z.object({
  oras: citySchema,
  strada: streetSchema,
  regiune: optionalRegionSchema,
  codPostal: optionalPostalCodeSchema,
  tara: optionalCountrySchema,
  telefon: optionalPhoneSchema,
  numeDestinatar: optionalRecipientSchema,
  label: optionalLabelSchema,
});

const cloneAddressSchema = z.object({
  addressId: positiveIdSchema,
  userId: optionalUserIdSchema,
});

const createUserAddressInputSchema = z.object({
  userId: requiredStringSchema,
  payload: createAddressSchema,
});

const createSnapshotAddressInputSchema = z.object({
  userId: optionalUserIdSchema,
  payload: createAddressSchema,
});

const updateAddressPayloadSchema = createAddressSchema
  .partial()
  .extend({ esteDefault: z.boolean().optional() });

const updateAddressInputSchema = z.object({
  addressId: positiveIdSchema,
  userId: optionalUserIdSchema,
  payload: updateAddressPayloadSchema,
});

const updateUserAddressInputSchema = z.object({
  userId: requiredStringSchema,
  addressId: positiveIdSchema,
  payload: updateAddressPayloadSchema,
});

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
  const input = parseOrThrow(cloneAddressSchema, { addressId, userId });
  const source = await ensureAddressExists(input.addressId);
  if (!source) {
    throw new Error("Adresa nu a fost gasita.");
  }
  if (source.tip !== "user") {
    throw new Error("Doar adresele de tip user pot fi clonate.");
  }
  if (input.userId && source.userId && source.userId !== input.userId) {
    throw new Error("Adresa nu apartine utilizatorului curent.");
  }

  const now = new Date().toISOString();
  const [created] = await db
    .insert(adrese)
    .values({
      userId: input.userId ?? source.userId,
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
  const input = parseOrThrow(createUserAddressInputSchema, { userId, payload });
  const normalized = normalizeAddress(input.payload);
  const [created] = await db
    .insert(adrese)
    .values({
      userId: input.userId,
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
  const input = parseOrThrow(createSnapshotAddressInputSchema, { userId, payload });
  const normalized = normalizeAddress(input.payload);
  const now = new Date().toISOString();
  const [created] = await db
    .insert(adrese)
    .values({
      userId: input.userId ?? null,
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
  const input = parseOrThrow(updateAddressInputSchema, {
    addressId,
    userId,
    payload,
  });
  const address = await ensureAddressExists(input.addressId);
  if (!address) {
    throw new Error("Adresa nu a fost gasita.");
  }
  if (address.tip === "snapshot") {
    throw new Error("Snapshot-urile nu pot fi modificate.");
  }
  if (input.userId && address.userId && address.userId !== input.userId) {
    throw new Error("Adresa nu apartine utilizatorului curent.");
  }

  const normalized = input.payload.oras || input.payload.strada ? normalizeAddress({
    oras: input.payload.oras ?? address.oras,
    strada: input.payload.strada ?? address.strada,
    regiune: input.payload.regiune ?? address.regiune,
    codPostal: input.payload.codPostal ?? address.codPostal,
    tara: input.payload.tara ?? address.tara,
    telefon: input.payload.telefon ?? address.telefon,
    numeDestinatar: input.payload.numeDestinatar ?? address.numeDestinatar,
    label: input.payload.label ?? address.label,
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
      esteDefault: input.payload.esteDefault ?? address.esteDefault,
    })
    .where(eq(adrese.id, input.addressId));
};

export const updateUserAddress = async ({
  userId,
  addressId,
  payload,
}: {
  userId: string;
  addressId: number;
  payload: Partial<CreateAddressDTO> & { esteDefault?: boolean };
}) => {
  const input = parseOrThrow(updateUserAddressInputSchema, {
    userId,
    addressId,
    payload,
  });
  return updateAddress(input);
};
