import { z } from "zod";
import {
  getApprovedImageUrlValidationMessage,
  isApprovedImageUrl,
} from "@/lib/security/media-sources";

export const MAX_WIZARD_VARIANTS = 50;
export const MAX_VARIANT_PRICES = 5;
export const MAX_VARIANT_IMAGES = 20;
export const MAX_VARIANT_ATTRIBUTES = 50;
export const PRODUCT_NAME_MAX_LENGTH = 255;
export const PRODUCT_SLUG_MAX_LENGTH = 255;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 5000;
export const PRODUCT_META_TITLE_MAX_LENGTH = 255;
export const PRODUCT_META_DESCRIPTION_MAX_LENGTH = 500;
export const BRAND_NAME_MAX_LENGTH = 255;
export const BRAND_SLUG_MAX_LENGTH = 255;
export const PRODUCT_BRAND_NAME_MAX_LENGTH = 255;
export const BRAND_LOGO_URL_MAX_LENGTH = 2048;
export const VARIANT_NAME_MAX_LENGTH = 255;
export const VARIANT_SLUG_MAX_LENGTH = 255;
export const VARIANT_SKU_MAX_LENGTH = 100;
export const VARIANT_ALT_MAX_LENGTH = 255;
export const IMAGE_ALT_MAX_LENGTH = VARIANT_ALT_MAX_LENGTH;
export const VARIANT_STOCK_NOTE_MAX_LENGTH = 1000;
export const VARIANT_CURRENCY_MAX_LENGTH = 10;
export const ATTRIBUTE_NAME_MAX_LENGTH = 100;
export const ATTRIBUTE_SLUG_MAX_LENGTH = 100;
export const ATTRIBUTE_VALUE_LABEL_MAX_LENGTH = 120;
export const ATTRIBUTE_VALUE_MAX_LENGTH = 100;
export const ATTRIBUTE_UNIT_MAX_LENGTH = 20;

const nonEmptyString = z.string().trim().min(1, "Camp obligatoriu.");
const imageUrlSchema = z
  .string()
  .trim()
  .url("URL-ul imaginii este invalid.")
  .max(2048, "URL-ul imaginii este prea lung.")
  .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage());
const positiveNumber = z.coerce.number().int().positive("ID invalid.");
const slugString = z
  .string()
  .trim()
  .min(1, "Slug obligatoriu.")
  .max(PRODUCT_SLUG_MAX_LENGTH, "Slug prea lung.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalid.");
const validDateTimeString = z
  .string()
  .trim()
  .min(1, "Data este obligatorie.")
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Data invalida.");

export const wizardFieldLabelMap: Record<string, string> = {
  productId: "Produs existent",
  product: "Produs",
  categoryId: "Categorie",
  name: "Nume",
  slug: "Slug",
  description: "Descriere",
  metaTitle: "Meta title",
  metaDescription: "Meta description",
  subcategoryId: "Subcategorie",
  brandName: "Brand",
  brandLogoUrl: "Logo brand",
  variants: "Variante",
  variantId: "ID varianta",
  sku: "SKU",
  stock: "Stoc",
  prices: "Preturi",
  value: "Valoare",
  type: "Tip",
  images: "Imagini",
  url: "URL imagine",
  alt: "Text alternativ",
  isPrimary: "Imagine principala",
  attributes: "Atribute",
  attributeId: "Atribut existent",
  valueId: "Valoare existenta",
  newAttribute: "Atribut nou",
  newValue: "Valoare noua",
  valueType: "Tip valoare",
  isFilterable: "Filtrabil",
  isVisible: "Vizibil",
  label: "Eticheta",
  unit: "Unitate",
};

export const productFieldLabelMap: Record<string, string> = {
  productId: "Produs",
  categoryId: "Produs > Categorie",
  subcategoryId: "Produs > Subcategorie",
  name: "Produs > Nume",
  slug: "Produs > Slug",
  description: "Produs > Descriere",
  metaTitle: "Produs > Meta title",
  metaDescription: "Produs > Meta description",
};

export const brandFieldLabelMap: Record<string, string> = {
  name: "Brand > Nume",
  slug: "Brand > Slug",
  logoUrl: "Brand > Logo",
  brandId: "Brand",
};

export const variantMetaFieldLabelMap: Record<string, string> = {
  variantId: "Varianta",
  name: "Varianta > Nume",
  slug: "Varianta > Slug",
  sku: "Varianta > SKU",
};

export const variantPriceFieldLabelMap: Record<string, string> = {
  variantId: "Varianta",
  priceId: "Pret",
  tip: "Pret > Tip",
  valoare: "Pret > Valoare",
  valuta: "Pret > Valuta",
  validDin: "Pret > Valabil din",
  validPana: "Pret > Valabil pana",
};

export const stockFieldLabelMap: Record<string, string> = {
  variantId: "Varianta",
  delta: "Stoc > Delta",
  motiv: "Stoc > Motiv",
  nota: "Stoc > Nota",
};

export const imageFieldLabelMap: Record<string, string> = {
  variantId: "Varianta",
  imageId: "Imagine",
  url: "Imagine > URL",
  alt: "Imagine > Text alternativ",
  isPrimary: "Imagine > Imagine principala",
};

export const variantAttributeFieldLabelMap: Record<string, string> = {
  variantId: "Varianta",
  linkId: "Atribut varianta",
  attributeId: "Atribut > Selectie",
  valueId: "Valoare > Selectie",
  newAttribute: "Atribut nou",
  "newAttribute.name": "Atribut nou > Nume",
  "newAttribute.slug": "Atribut nou > Slug",
  "newAttribute.valueType": "Atribut nou > Tip valoare",
  "newValue.label": "Valoare noua > Eticheta",
  "newValue.value": "Valoare noua > Valoare concreta",
  "newValue.slug": "Valoare noua > Slug",
  "newValue.unit": "Valoare noua > Unitate",
};

export const wizardAttributeItemSchema = z
  .object({
    attributeId: positiveNumber.optional(),
    value: z.string().trim().optional(),
    valueId: positiveNumber.optional(),
    newAttribute: z
      .object({
        name: nonEmptyString.max(ATTRIBUTE_NAME_MAX_LENGTH),
        slug: slugString.max(ATTRIBUTE_SLUG_MAX_LENGTH),
        valueType: z.enum(["text", "color", "number", "boolean"]).default("text"),
        isFilterable: z.boolean().default(true),
        isVisible: z.boolean().default(true),
      })
      .optional(),
    newValue: z
      .object({
        label: nonEmptyString.max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH),
        value: nonEmptyString.max(ATTRIBUTE_VALUE_MAX_LENGTH),
        slug: slugString.max(ATTRIBUTE_SLUG_MAX_LENGTH),
        unit: z.string().trim().max(ATTRIBUTE_UNIT_MAX_LENGTH).optional(),
      })
      .optional(),
  })
  .superRefine((input, ctx) => {
    const hasExistingAttribute = typeof input.attributeId === "number";
    const hasNewAttribute = !!input.newAttribute;
    const hasExistingValue = typeof input.valueId === "number" || !!input.value;
    const hasNewValue = !!input.newValue;

    if (hasExistingAttribute === hasNewAttribute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege un atribut existent sau creeaza unul nou.",
        path: ["attributeId"],
      });
    }

    if (hasExistingValue === hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege o valoare existenta sau creeaza una noua.",
        path: ["valueId"],
      });
    }

    if (hasNewAttribute && !hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pentru atribut nou trebuie sa adaugi si valoare noua.",
        path: ["newValue"],
      });
    }
  });

export const saveWizardSchema = z.object({
  mode: z.enum(["existing", "new"]),
  productId: positiveNumber.optional(),
  product: z
    .object({
      categoryId: positiveNumber,
      name: nonEmptyString.max(
        PRODUCT_NAME_MAX_LENGTH,
        "Numele produsului este prea lung.",
      ),
      description: z.string().trim().max(PRODUCT_DESCRIPTION_MAX_LENGTH).optional(),
      metaTitle: z.string().trim().max(PRODUCT_META_TITLE_MAX_LENGTH).optional(),
      metaDescription: z
        .string()
        .trim()
        .max(PRODUCT_META_DESCRIPTION_MAX_LENGTH)
        .optional(),
      slug: slugString.max(PRODUCT_SLUG_MAX_LENGTH),
      subcategoryId: positiveNumber.optional(),
      brandName: z.string().trim().max(PRODUCT_BRAND_NAME_MAX_LENGTH).optional(),
      brandLogoUrl: z
        .string()
        .trim()
        .url()
        .max(BRAND_LOGO_URL_MAX_LENGTH)
        .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
        .optional(),
    })
    .optional(),
  variants: z
    .array(
      z.object({
        variantId: positiveNumber.optional(),
        name: nonEmptyString.max(
          VARIANT_NAME_MAX_LENGTH,
          "Numele variantei este prea lung.",
        ),
        slug: slugString.max(VARIANT_SLUG_MAX_LENGTH),
        sku: nonEmptyString.max(VARIANT_SKU_MAX_LENGTH),
        isActive: z.boolean(),
        isNew: z.boolean(),
        isTop: z.boolean(),
        stock: z.coerce.number().int().min(0),
        prices: z
          .array(
            z.object({
              value: z.coerce.number().positive(),
              type: z.enum(["standard", "reducere", "promo"]),
            }),
          )
          .min(1)
          .max(
            MAX_VARIANT_PRICES,
            `Maximum ${MAX_VARIANT_PRICES} preturi per varianta.`,
          ),
        images: z
          .array(
            z.object({
              url: imageUrlSchema,
              alt: z.string().trim().max(VARIANT_ALT_MAX_LENGTH),
              isPrimary: z.boolean(),
            }),
          )
          .max(
            MAX_VARIANT_IMAGES,
            `Maximum ${MAX_VARIANT_IMAGES} imagini per varianta.`,
          ),
        attributes: z
          .array(wizardAttributeItemSchema)
          .max(
            MAX_VARIANT_ATTRIBUTES,
            `Maximum ${MAX_VARIANT_ATTRIBUTES} atribute per varianta.`,
          ),
      }),
    )
    .min(1)
    .max(MAX_WIZARD_VARIANTS, `Maximum ${MAX_WIZARD_VARIANTS} variante.`),
});

export const updateProductSchema = z.object({
  productId: positiveNumber,
  categoryId: positiveNumber,
  subcategoryId: positiveNumber.optional(),
  name: nonEmptyString.max(PRODUCT_NAME_MAX_LENGTH),
  slug: slugString.max(PRODUCT_SLUG_MAX_LENGTH),
  description: z.string().trim().max(PRODUCT_DESCRIPTION_MAX_LENGTH).optional(),
  metaTitle: z.string().trim().max(PRODUCT_META_TITLE_MAX_LENGTH).optional(),
  metaDescription: z
    .string()
    .trim()
    .max(PRODUCT_META_DESCRIPTION_MAX_LENGTH)
    .optional(),
}).superRefine((input, ctx) => {
  if (typeof input.subcategoryId === "number" && !input.categoryId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Categoria este obligatorie.",
      path: ["categoryId"],
    });
  }
});

export const deleteProductSchema = z.object({ productId: positiveNumber });

export const variantMetaSchema = z.object({
  variantId: positiveNumber,
  name: nonEmptyString.max(
    VARIANT_NAME_MAX_LENGTH,
    "Numele variantei este prea lung.",
  ),
  slug: slugString.max(VARIANT_SLUG_MAX_LENGTH),
  sku: nonEmptyString.max(VARIANT_SKU_MAX_LENGTH),
  isActive: z.boolean(),
  isNew: z.boolean(),
  isTop: z.boolean(),
});

export const variantPriceSchema = z.object({
  variantId: positiveNumber,
  priceId: positiveNumber.optional(),
  tip: z.enum(["standard", "reducere", "promo"]),
  valoare: z.coerce.number().positive(),
  valuta: nonEmptyString.max(VARIANT_CURRENCY_MAX_LENGTH),
  validDin: validDateTimeString,
  validPana: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        !value || !value.trim() || !Number.isNaN(new Date(value).getTime()),
      "Data de sfarsit invalida.",
    ),
});

export const closePriceSchema = z.object({
  variantId: positiveNumber,
  priceId: positiveNumber,
});

export const stockSchema = z.object({
  variantId: positiveNumber,
  delta: z
    .coerce
    .number()
    .int()
    .refine((value) => value !== 0, "Delta nu poate fi 0."),
  motiv: z.enum(["manual", "comanda", "retur", "import"]),
  nota: z.string().trim().max(VARIANT_STOCK_NOTE_MAX_LENGTH).optional(),
});

export const imageSchema = z.object({
  variantId: positiveNumber,
  imageId: positiveNumber.optional(),
  url: imageUrlSchema,
  alt: nonEmptyString.max(VARIANT_ALT_MAX_LENGTH),
  isPrimary: z.boolean(),
});

export const deleteImageSchema = z.object({
  variantId: positiveNumber,
  imageId: positiveNumber,
});

export const attributeSchema = z
  .object({
    variantId: positiveNumber,
    linkId: positiveNumber.optional(),
    attributeId: positiveNumber.optional(),
    valueId: positiveNumber.optional(),
    newAttribute: z
      .object({
        name: nonEmptyString.max(ATTRIBUTE_NAME_MAX_LENGTH),
        slug: slugString.max(ATTRIBUTE_SLUG_MAX_LENGTH),
        valueType: z.enum(["text", "color", "number", "boolean"]).default("text"),
        isFilterable: z.boolean().default(true),
        isVisible: z.boolean().default(true),
      })
      .optional(),
    newValue: z
      .object({
        label: nonEmptyString.max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH),
        value: nonEmptyString.max(ATTRIBUTE_VALUE_MAX_LENGTH),
        slug: slugString.max(ATTRIBUTE_SLUG_MAX_LENGTH),
        unit: z.string().trim().max(ATTRIBUTE_UNIT_MAX_LENGTH).optional(),
      })
      .optional(),
  })
  .superRefine((input, ctx) => {
    const hasExistingAttribute = typeof input.attributeId === "number";
    const hasNewAttribute = !!input.newAttribute;
    const hasExistingValue = typeof input.valueId === "number";
    const hasNewValue = !!input.newValue;

    if (hasExistingAttribute === hasNewAttribute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege un atribut existent sau creeaza unul nou.",
        path: ["attributeId"],
      });
    }

    if (hasExistingValue === hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege o valoare existenta sau creeaza una noua.",
        path: ["valueId"],
      });
    }

    if (hasNewAttribute && !hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pentru atribut nou trebuie sa adaugi si valoare noua.",
        path: ["newValue"],
      });
    }
  });

export const deleteAttributeSchema = z.object({
  variantId: positiveNumber,
  linkId: positiveNumber,
});

export const deleteVariantSchema = z.object({
  variantId: positiveNumber,
});

export const brandSchema = z.object({
  name: nonEmptyString.max(BRAND_NAME_MAX_LENGTH, "Numele brandului este prea lung."),
  slug: slugString.max(BRAND_SLUG_MAX_LENGTH),
  logoUrl: z
    .string()
    .trim()
    .url()
    .max(BRAND_LOGO_URL_MAX_LENGTH)
    .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
    .optional(),
});

export const updateBrandSchema = brandSchema.extend({
  brandId: positiveNumber,
});

export const brandIdSchema = z.object({
  brandId: positiveNumber,
});

export const formatWizardIssuePath = (path: readonly PropertyKey[]) => {
  if (path.length === 0) return "Formular";

  const parts: string[] = [];
  let index = 0;

  while (index < path.length) {
    const segment = path[index];

    if (segment === "product") {
      parts.push("Produs");
      index += 1;
      continue;
    }

    if (segment === "productId") {
      parts.push("Produs existent");
      index += 1;
      continue;
    }

    if (segment === "variants" && typeof path[index + 1] === "number") {
      parts.push(`Varianta ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "prices" && typeof path[index + 1] === "number") {
      parts.push(`Pret ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "images" && typeof path[index + 1] === "number") {
      parts.push(`Imagine ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "attributes" && typeof path[index + 1] === "number") {
      parts.push(`Atribut ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (typeof segment === "string") {
      parts.push(wizardFieldLabelMap[segment] ?? segment);
    }

    index += 1;
  }

  return parts.join(" > ");
};
