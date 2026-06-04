"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_TITLE_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
  VARIANT_NAME_MAX_LENGTH,
  VARIANT_SKU_MAX_LENGTH,
  VARIANT_SLUG_MAX_LENGTH,
} from "@/features/admin-products/validation";
import {
  generateSku,
  generateSlug,
  generateVariantImageAlt,
} from "@/features/admin-products/utils";
import { normalizeSlugInput } from "@/lib/utils/slug";
import { copyImagesFrom } from "@/features/admin-products/image-manager-helpers";
import type {
  BrandOption,
  Variant,
  VariantAttribute,
  VariantImage,
  VariantPrice,
  Step,
} from "@/features/admin-products/types";

type WizardData = {
  existingProducts: {
    id: string;
    name: string;
    brand: string;
    subcategory: string;
    subcategoryId: string;
    variants: {
      id: string;
      name: string;
      slug: string;
      sku: string;
      isActive: boolean;
      isNew: boolean;
      isTop: boolean;
      stock: string;
      prices: { id: string; value: string; type: "standard" | "reducere" | "promo" }[];
      images: { id: string; url: string; alt: string; isPrimary: boolean }[];
      attributes: VariantAttribute[];
    }[];
  }[];
  categories: { id: string; name: string }[];
  subcategories: Record<string, { id: string; name: string }[]>;
  brands: { id: string; name: string; logoUrl?: string | null }[];
  attributes: {
    id: string;
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
    values: { id: string; label: string; value: string; slug: string }[];
  }[];
  attributesBySubcategory: Record<string, string[]>;
};

type WizardState = {
  data: WizardData;
  currentStep: Step;
  productMode: "existing" | "new";
  selectedProductId: string;
  productDropdownOpen: boolean;
  productName: string;
  productDescription: string;
  productMetaTitle: string;
  productMetaDescription: string;
  productSlug: string;
  productSlugEdited: boolean;
  selectedCategory: string;
  selectedSubcategory: string;
  brandOptions: BrandOption[];
  selectedBrand: string;
  newBrandName: string;
  newBrandLogoUrl: string;
  categoryDropdownOpen: boolean;
  subcategoryDropdownOpen: boolean;
  brandDropdownOpen: boolean;
  commonAttributes: VariantAttribute[];
  variants: Variant[];
  expandedVariant: string;
};

type WizardActions = {
  setCurrentStep: (step: Step) => void;
  setProductMode: (mode: "existing" | "new") => void;
  setSelectedProductId: (id: string) => void;
  setProductDropdownOpen: (open: boolean) => void;
  setProductName: (value: string) => void;
  setProductDescription: (value: string) => void;
  setProductMetaTitle: (value: string) => void;
  setProductMetaDescription: (value: string) => void;
  setProductSlug: (value: string) => void;
  setProductSlugEdited: (value: boolean) => void;
  setSelectedCategory: (value: string) => void;
  setSelectedSubcategory: (value: string) => void;
  setBrandOptions: (updater: (prev: BrandOption[]) => BrandOption[]) => void;
  setSelectedBrand: (value: string) => void;
  setNewBrandName: (value: string) => void;
  setNewBrandLogoUrl: (value: string) => void;
  setCategoryDropdownOpen: (open: boolean) => void;
  setSubcategoryDropdownOpen: (open: boolean) => void;
  setBrandDropdownOpen: (open: boolean) => void;
  setCommonAttributes: (updater: (prev: VariantAttribute[]) => VariantAttribute[]) => void;
  setVariants: (updater: (prev: Variant[]) => Variant[]) => void;
  setExpandedVariant: (id: string) => void;
  nextId: () => string;

  getSelectedProduct: () => WizardData["existingProducts"][number] | undefined;
  getSelectedBrandName: () => string;
  getBaseVariantName: () => string;
  getAllowedAttributes: () => (WizardData["attributes"][number] & {
    linkedToSubcategory: boolean;
  })[];
  ensureVariantDefaults: () => void;

  addVariant: () => void;
  removeVariant: (variantId: string) => void;
  updateVariant: (variantId: string, updates: Partial<Variant>) => void;
  updateVariantName: (variantId: string, name: string) => void;
  updateVariantSlug: (variantId: string, slug: string) => void;
  updateVariantSku: (variantId: string, sku: string) => void;

  addPrice: (variantId: string) => void;
  removePrice: (variantId: string, priceId: string) => void;
  updatePrice: (
    variantId: string,
    priceId: string,
    updates: Partial<VariantPrice>,
  ) => void;

  addImage: (variantId: string) => void;
  addImagesMany: (
    variantId: string,
    uploaded: { url: string; alt: string }[],
  ) => void;
  copyImagesFromVariant: (
    targetVariantId: string,
    sourceVariantId: string,
  ) => void;
  removeImage: (variantId: string, imageId: string) => void;
  updateImage: (
    variantId: string,
    imageId: string,
    updates: Partial<VariantImage>,
  ) => void;
  setPrimaryImage: (variantId: string, imageId: string) => void;

  addAttribute: (variantId: string, attributeId: string) => void;
  removeAttribute: (variantId: string, attributeId: string) => void;
  updateAttribute: (
    variantId: string,
    attributeId: string,
    value: string,
  ) => void;
  upsertAttribute: (variantId: string, attribute: VariantAttribute) => void;
  upsertCommonAttribute: (attribute: VariantAttribute) => void;
  removeCommonAttribute: (attributeId: string) => void;

  canProceedToStep2: () => boolean;
  canProceedToStep3: () => boolean;
};

type WizardContextValue = {
  state: WizardState;
  actions: WizardActions;
};

const WizardContext = createContext<WizardContextValue | null>(null);

export function useAddProductWizard() {
  const ctx = useContext(WizardContext);
  if (!ctx)
    throw new Error(
      "useAddProductWizard must be used within AddProductWizardProvider",
    );
  return ctx;
}

type ProviderProps = {
  data: WizardData;
  children: ReactNode;
};

export function AddProductWizardProvider({ data, children }: ProviderProps) {
  const searchParams = useSearchParams();
  const idSeq = useRef(1);
  const tempIdPrefix = useRef("tmp-");
  const nextId = useCallback(
    () => `${tempIdPrefix.current}${idSeq.current++}`,
    [],
  );

  const modeParam = searchParams.get("mode");
  const productIdParam = searchParams.get("productId");
  const stepParam = searchParams.get("step");
  const hasValidPreselect =
    modeParam === "existing" &&
    !!productIdParam &&
    data.existingProducts.some((p) => p.id === productIdParam);
  const initialStep: Step = stepParam === "3" ? 3 : stepParam === "2" ? 2 : 1;
  const preselectedProductName =
    hasValidPreselect && initialStep !== 1
      ? (data.existingProducts.find((p) => p.id === productIdParam)?.name ?? "")
      : "";
  const preselectedProductBrand =
    hasValidPreselect && initialStep !== 1
      ? (data.existingProducts.find((p) => p.id === productIdParam)?.brand ?? "")
      : "";

  const [currentStep, setCurrentStep] = useState<Step>(() =>
    hasValidPreselect ? initialStep : 1,
  );

  const [productMode, setProductMode] = useState<"existing" | "new">(() =>
    hasValidPreselect ? "existing" : "new",
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(() =>
    hasValidPreselect ? (productIdParam as string) : "",
  );
  const [productDropdownOpen, setProductDropdownOpenRaw] = useState(false);

  const [productName, setProductName] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productMetaTitle, setProductMetaTitle] = useState("");
  const [productMetaDescription, setProductMetaDescription] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [productSlugEdited, setProductSlugEdited] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [brandOptions, setBrandOptions] = useState<BrandOption[]>(data.brands);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandLogoUrl, setNewBrandLogoUrl] = useState("");
  const [categoryDropdownOpen, setCategoryDropdownOpenRaw] = useState(false);
  const [subcategoryDropdownOpen, setSubcategoryDropdownOpenRaw] = useState(false);
  const [brandDropdownOpen, setBrandDropdownOpenRaw] = useState(false);
  const [commonAttributes, setCommonAttributes] = useState<VariantAttribute[]>([]);

  const setProductDropdownOpen = useCallback((open: boolean) => {
    if (open) {
      setProductDropdownOpenRaw(true);
      setCategoryDropdownOpenRaw(false);
      setSubcategoryDropdownOpenRaw(false);
      setBrandDropdownOpenRaw(false);
      return;
    }
    setProductDropdownOpenRaw(false);
  }, []);

  const setCategoryDropdownOpen = useCallback((open: boolean) => {
    if (open) {
      setCategoryDropdownOpenRaw(true);
      setProductDropdownOpenRaw(false);
      setSubcategoryDropdownOpenRaw(false);
      setBrandDropdownOpenRaw(false);
      return;
    }
    setCategoryDropdownOpenRaw(false);
  }, []);

  const setSubcategoryDropdownOpen = useCallback((open: boolean) => {
    if (open) {
      setSubcategoryDropdownOpenRaw(true);
      setProductDropdownOpenRaw(false);
      setCategoryDropdownOpenRaw(false);
      setBrandDropdownOpenRaw(false);
      return;
    }
    setSubcategoryDropdownOpenRaw(false);
  }, []);

  const setBrandDropdownOpen = useCallback((open: boolean) => {
    if (open) {
      setBrandDropdownOpenRaw(true);
      setProductDropdownOpenRaw(false);
      setCategoryDropdownOpenRaw(false);
      setSubcategoryDropdownOpenRaw(false);
      return;
    }
    setBrandDropdownOpenRaw(false);
  }, []);

  const [variants, setVariants] = useState<Variant[]>([
    {
      id: "1",
      name: preselectedProductName,
      slug: preselectedProductName
        ? generateSlug(preselectedProductName, VARIANT_SLUG_MAX_LENGTH)
        : "",
      slugEdited: false,
      sku: preselectedProductName
        ? generateSku(preselectedProductBrand, preselectedProductName)
        : "",
      skuEdited: false,
      isActive: true,
      isNew: false,
      isTop: false,
      prices: [{ id: "1", value: "", type: "standard" }],
      images: [],
      stock: "",
      attributes: [],
    },
  ]);
  const [expandedVariant, setExpandedVariant] = useState<string>("1");
  const commonAttributesRef = useRef<VariantAttribute[]>(commonAttributes);

  useEffect(() => {
    commonAttributesRef.current = commonAttributes;
  }, [commonAttributes]);

  const cloneCommonAttributes = useCallback(
    (attributes: VariantAttribute[] = commonAttributesRef.current) =>
      attributes.map((attribute) => ({
        ...attribute,
        isCommon: true,
      })),
    [],
  );

  const deriveCommonAttributes = useCallback(
    (variantsToInspect: Variant[]): VariantAttribute[] => {
      if (variantsToInspect.length === 0) return [];

      const attributeBuckets = new Map<string, VariantAttribute[]>();

      for (const variant of variantsToInspect) {
        for (const attribute of variant.attributes) {
          const bucket = attributeBuckets.get(attribute.attributeId) ?? [];
          bucket.push(attribute);
          attributeBuckets.set(attribute.attributeId, bucket);
        }
      }

      return Array.from(attributeBuckets.entries())
        .filter(([, attributes]) => {
          if (attributes.length !== variantsToInspect.length) return false;

          const [first] = attributes;
          return attributes.every(
            (attribute) =>
              attribute.attributeName === first.attributeName &&
              (attribute.attributeSlug ?? "") === (first.attributeSlug ?? "") &&
              (attribute.attributeSource ?? "existing") ===
                (first.attributeSource ?? "existing") &&
              (attribute.valueId ?? "") === (first.valueId ?? "") &&
              (attribute.valueLabel ?? "") === (first.valueLabel ?? "") &&
              (attribute.valueSlug ?? "") === (first.valueSlug ?? "") &&
              (attribute.valueSource ?? "existing") ===
                (first.valueSource ?? "existing") &&
              (attribute.valueType ?? "text") === (first.valueType ?? "text") &&
              Boolean(attribute.isFilterable) === Boolean(first.isFilterable) &&
              Boolean(attribute.isVisible) === Boolean(first.isVisible) &&
              attribute.value === first.value,
          );
        })
        .map(([, attributes]) => ({
          ...attributes[0],
          isCommon: true,
        }));
    },
    [],
  );

  const createDefaultVariant = useCallback(
    (
      baseName: string,
      brandName: string,
      attributes: VariantAttribute[] = commonAttributesRef.current,
    ): Variant => ({
      id: nextId(),
      name: baseName,
      slug: baseName ? generateSlug(baseName, VARIANT_SLUG_MAX_LENGTH) : "",
      slugEdited: false,
      sku: baseName ? generateSku(brandName, baseName) : "",
      skuEdited: false,
      isActive: true,
      isNew: false,
      isTop: false,
      prices: [{ id: nextId(), value: "", type: "standard" }],
      images: [],
      stock: "",
      attributes: cloneCommonAttributes(attributes),
    }),
    [cloneCommonAttributes, nextId],
  );

  const getSelectedProduct = useCallback(
    () => data.existingProducts.find((p) => p.id === selectedProductId),
    [data.existingProducts, selectedProductId],
  );

  const getSelectedBrandName = useCallback(
    () =>
      productMode === "existing"
        ? (getSelectedProduct()?.brand?.trim() ?? "")
        : (brandOptions.find((b) => b.id === selectedBrand)?.name ?? ""),
    [brandOptions, getSelectedProduct, productMode, selectedBrand],
  );

  const getBaseVariantName = useCallback(
    () =>
      productMode === "existing"
        ? (getSelectedProduct()?.name ?? "")
        : productName,
    [getSelectedProduct, productMode, productName],
  );

  const getCurrentSubcategoryId = useCallback(
    () =>
      productMode === "existing"
        ? (getSelectedProduct()?.subcategoryId ?? "")
        : selectedSubcategory,
    [getSelectedProduct, productMode, selectedSubcategory],
  );

  const getAllowedAttributes = useCallback(() => {
    const subcategoryId = getCurrentSubcategoryId();
    const linkedIds = new Set(data.attributesBySubcategory[subcategoryId] ?? []);
    return data.attributes.map((attribute) => ({
      ...attribute,
      linkedToSubcategory: linkedIds.has(attribute.id),
    }));
  }, [data.attributes, data.attributesBySubcategory, getCurrentSubcategoryId]);

  const baseVariantName = getBaseVariantName();
  const resolvedBrandName = getSelectedBrandName();
  const variantSourceKey =
    productMode === "existing" ? `existing:${selectedProductId}` : "new";
  const lastVariantSourceKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastVariantSourceKeyRef.current === variantSourceKey) return;
    lastVariantSourceKeyRef.current = variantSourceKey;

    let nextVariants: Variant[] = [
      createDefaultVariant(baseVariantName, resolvedBrandName),
    ];
    let nextExpandedVariantId = nextVariants[0]?.id ?? "";
    if (productMode === "existing" && selectedProductId) {
      const selectedProduct = data.existingProducts.find(
        (product) => product.id === selectedProductId,
      );
      const mappedExistingVariants =
        selectedProduct?.variants.map((variant) => ({
          id: `existing-${variant.id}`,
          existingVariantId: Number(variant.id),
          name: variant.name,
          slug: variant.slug,
          slugEdited: true,
          sku: variant.sku,
          skuEdited: true,
          isActive: variant.isActive,
          isNew: variant.isNew,
          isTop: variant.isTop,
          prices: variant.prices.map((price) => ({
            id: price.id,
            value: price.value,
            type: price.type,
          })),
          images: variant.images.map((image) => ({
            id: image.id,
            url: image.url,
            alt: image.alt,
            isPrimary: image.isPrimary,
          })),
          stock: variant.stock,
          attributes: variant.attributes.map((attribute) => ({
            ...attribute,
            attributeSource: attribute.attributeSource ?? "existing",
            valueSource: attribute.valueSource ?? "existing",
            isCommon: false,
            })),
        })) ?? [];

      const derivedCommonAttributes =
        deriveCommonAttributes(mappedExistingVariants);
      const commonAttributeIds = new Set(
        derivedCommonAttributes.map((attribute) => attribute.attributeId),
      );
      const normalizedExistingVariants = mappedExistingVariants.map((variant) => ({
        ...variant,
        attributes: variant.attributes.map((attribute) => ({
          ...attribute,
          isCommon: commonAttributeIds.has(attribute.attributeId),
        })),
      }));

      const draftNewVariant = createDefaultVariant(
        baseVariantName,
        resolvedBrandName,
        derivedCommonAttributes,
      );

      if (normalizedExistingVariants.length > 0) {
        nextVariants = [...normalizedExistingVariants, draftNewVariant];
      } else {
        nextVariants = [draftNewVariant];
      }
      nextExpandedVariantId = draftNewVariant.id;
      setCommonAttributes(derivedCommonAttributes);
    } else {
      setCommonAttributes([]);
    }
    // Reset variants whenever source context changes (new/existing or selected product).
    setVariants(nextVariants);
    setExpandedVariant(nextExpandedVariantId);
  }, [
    data.existingProducts,
    baseVariantName,
    createDefaultVariant,
    deriveCommonAttributes,
    productMode,
    resolvedBrandName,
    selectedProductId,
    variantSourceKey,
  ]);

  useEffect(() => {
    // Keep auto-generated SKU in sync with brand changes for variants not manually edited.
    setVariants((prev) =>
      prev.map((variant) =>
        variant.skuEdited
          ? variant
          : {
              ...variant,
              sku: variant.name.trim()
                ? generateSku(resolvedBrandName, variant.name)
                : "",
            },
      ),
    );
  }, [resolvedBrandName]);

  useEffect(() => {
    const availableAttributeIds = new Set(
      data.attributes.map((attribute) => attribute.id),
    );
    setCommonAttributes((prev) =>
      prev.filter(
        (item) =>
          item.attributeSource === "new" ||
          availableAttributeIds.has(item.attributeId),
      ),
    );
    // Sync variant attributes with the currently available attribute catalog.
    setVariants((prev) =>
      prev.map((variant) => ({
        ...variant,
        attributes: variant.attributes.filter(
          (item) =>
            item.attributeSource === "new" ||
            availableAttributeIds.has(item.attributeId),
        ),
      })),
    );
  }, [productMode, selectedProductId, selectedSubcategory, data.attributes]);

  const ensureVariantDefaults = useCallback(() => {
    const baseName = getBaseVariantName();
    if (!baseName) return;

    setVariants((list) =>
      list.map((variant) => {
        if (variant.name.trim()) return variant;
        const nextName = baseName;
        return {
          ...variant,
          name: nextName,
          slug: generateSlug(nextName, VARIANT_SLUG_MAX_LENGTH),
          slugEdited: false,
          sku: variant.skuEdited
            ? variant.sku
            : generateSku(getSelectedBrandName(), nextName),
          skuEdited: variant.skuEdited,
        };
      }),
    );
  }, [getBaseVariantName, getSelectedBrandName]);

  const addVariant = useCallback(() => {
    const baseName = getBaseVariantName();
    const newVariant = createDefaultVariant(baseName, getSelectedBrandName());
    setVariants((prev) => [...prev, newVariant]);
    setExpandedVariant(newVariant.id);
  }, [createDefaultVariant, getBaseVariantName, getSelectedBrandName]);

  const removeVariant = useCallback((variantId: string) => {
    setVariants((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((v) => v.id !== variantId);
      if (expandedVariant === variantId) {
        setExpandedVariant(next[0]?.id ?? "");
      }
      return next;
    });
  }, [expandedVariant]);

  const updateVariant = useCallback((variantId: string, updates: Partial<Variant>) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, ...updates } : v)),
    );
  }, []);

  const updateVariantName = useCallback((variantId: string, name: string) => {
    setVariants((prev) =>
      prev.map((variant) => {
        if (variant.id !== variantId) return variant;
        const nextName = name;
        const nextSlug = variant.slugEdited
          ? variant.slug
          : generateSlug(nextName, VARIANT_SLUG_MAX_LENGTH);
        const nextSku = variant.skuEdited
          ? variant.sku
          : generateSku(getSelectedBrandName(), nextName);
        return { ...variant, name: nextName, slug: nextSlug, sku: nextSku };
      }),
    );
  }, [getSelectedBrandName]);

  const updateVariantSlug = useCallback((variantId: string, slug: string) => {
    setVariants((prev) =>
      prev.map((variant) => {
        if (variant.id !== variantId) return variant;
        const nextSlug = normalizeSlugInput(slug, VARIANT_SLUG_MAX_LENGTH);
        return { ...variant, slug: nextSlug, slugEdited: nextSlug.trim() !== "" };
      }),
    );
  }, []);

  const updateVariantSku = useCallback((variantId: string, sku: string) => {
    setVariants((prev) =>
      prev.map((variant) => {
        if (variant.id !== variantId) return variant;
        const trimmed = sku.trim();
        return { ...variant, sku, skuEdited: trimmed !== "" };
      }),
    );
  }, []);

  const addPrice = useCallback((variantId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              prices: [
                ...v.prices,
                { id: nextId(), value: "", type: "standard" },
              ],
            }
          : v,
      ),
    );
  }, [nextId]);

  const removePrice = useCallback((variantId: string, priceId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? { ...v, prices: v.prices.filter((p) => p.id !== priceId) }
          : v,
      ),
    );
  }, []);

  const updatePrice = useCallback((
    variantId: string,
    priceId: string,
    updates: Partial<VariantPrice>,
  ) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              prices: v.prices.map((p) =>
                p.id === priceId ? { ...p, ...updates } : p,
              ),
            }
          : v,
      ),
    );
  }, []);

  const addImage = useCallback((variantId: string) => {
    const variant = variants.find((v) => v.id === variantId);
    const nextIndex = (variant?.images.length ?? 0) + 1;
    const newImage: VariantImage = {
      id: nextId(),
      url: "",
      alt: generateVariantImageAlt(
        variant?.slug || variant?.name || "imagine-varianta",
        nextIndex,
      ),
      isPrimary: variant?.images.length === 0,
    };
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId ? { ...v, images: [...v.images, newImage] } : v,
      ),
    );
  }, [nextId, variants]);

  const addImagesMany = useCallback(
    (variantId: string, uploaded: { url: string; alt: string }[]) => {
      if (uploaded.length === 0) return;
      setVariants((prev) =>
        prev.map((v) => {
          if (v.id !== variantId) return v;
          const startEmpty = v.images.length === 0;
          const newImages: VariantImage[] = uploaded.map((item, index) => ({
            id: nextId(),
            url: item.url,
            alt: item.alt,
            isPrimary: startEmpty && index === 0,
          }));
          return { ...v, images: [...v.images, ...newImages] };
        }),
      );
    },
    [nextId],
  );

  const copyImagesFromVariant = useCallback(
    (targetVariantId: string, sourceVariantId: string) => {
      setVariants((prev) => {
        const source = prev.find((v) => v.id === sourceVariantId);
        if (!source || source.images.length === 0) return prev;
        return prev.map((v) => {
          if (v.id !== targetVariantId) return v;
          const copied = copyImagesFrom(source.images, {
            existingCount: v.images.length,
            makeId: nextId,
            makeAlt: (oneBased) =>
              generateVariantImageAlt(
                v.slug || v.name,
                v.images.length + oneBased,
              ),
          });
          return { ...v, images: [...v.images, ...copied] };
        });
      });
    },
    [nextId],
  );

  const removeImage = useCallback((variantId: string, imageId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? { ...v, images: v.images.filter((i) => i.id !== imageId) }
          : v,
      ),
    );
  }, []);

  const updateImage = useCallback((
    variantId: string,
    imageId: string,
    updates: Partial<VariantImage>,
  ) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              images: v.images.map((i) =>
                i.id === imageId ? { ...i, ...updates } : i,
              ),
            }
          : v,
      ),
    );
  }, []);

  const setPrimaryImage = useCallback((variantId: string, imageId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              images: v.images.map((i) => ({
                ...i,
                isPrimary: i.id === imageId,
              })),
            }
          : v,
      ),
    );
  }, []);

  const addAttribute = useCallback((variantId: string, attributeId: string) => {
    const attr = getAllowedAttributes().find((a) => a.id === attributeId);
    if (!attr) return;

    const variant = variants.find((v) => v.id === variantId);
    if (variant?.attributes.some((a) => a.attributeId === attributeId)) return;

    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: [
                ...v.attributes,
                {
                  attributeId,
                  attributeName: attr.name,
                  attributeSlug: attr.slug,
                  attributeSource: "existing",
                  valueId: "",
                  valueLabel: "",
                  valueSlug: "",
                  valueSource: "existing",
                  valueType: attr.valueType,
                  isFilterable: attr.isFilterable,
                  isVisible: attr.isVisible,
                  isCommon: false,
                  value: "",
                },
              ],
            }
          : v,
      ),
    );
  }, [getAllowedAttributes, variants]);

  const removeAttribute = useCallback((variantId: string, attributeId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: v.attributes.filter(
                (a) => a.attributeId !== attributeId,
              ),
            }
          : v,
      ),
    );
  }, []);

  const updateAttribute = useCallback((
    variantId: string,
    attributeId: string,
    value: string,
  ) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: v.attributes.map((a) =>
                a.attributeId === attributeId ? { ...a, value } : a,
              ),
            }
          : v,
      ),
    );
  }, []);

  const upsertAttribute = useCallback((variantId: string, attribute: VariantAttribute) => {
    setVariants((prev) =>
      prev.map((variant) =>
        variant.id === variantId
          ? {
              ...variant,
              attributes: [
                ...variant.attributes.filter(
                  (item) => item.attributeId !== attribute.attributeId,
                ),
                {
                  ...attribute,
                  isCommon: false,
                },
              ],
            }
          : variant,
      ),
    );
  }, []);

  const upsertCommonAttribute = useCallback((attribute: VariantAttribute) => {
    const normalized = { ...attribute, isCommon: true };
    setCommonAttributes((prev) => [
      ...prev.filter((item) => item.attributeId !== normalized.attributeId),
      normalized,
    ]);

    setVariants((prev) =>
      prev.map((variant) => {
        const existing = variant.attributes.find(
          (item) => item.attributeId === normalized.attributeId,
        );
        if (!existing) {
          return {
            ...variant,
            attributes: [...variant.attributes, normalized],
          };
        }

        if (existing.isCommon) {
          return {
            ...variant,
            attributes: [
              ...variant.attributes.filter(
                (item) => item.attributeId !== normalized.attributeId,
              ),
              normalized,
            ],
          };
        }

        return variant;
      }),
    );
  }, []);

  const removeCommonAttribute = useCallback((attributeId: string) => {
    setCommonAttributes((prev) =>
      prev.filter((attribute) => attribute.attributeId !== attributeId),
    );
    setVariants((prev) =>
      prev.map((variant) => ({
        ...variant,
        attributes: variant.attributes.filter(
          (attribute) =>
            attribute.attributeId !== attributeId || !attribute.isCommon,
        ),
      })),
    );
  }, []);

  const canProceedToStep2 = useCallback(() => {
    if (productMode === "existing") {
      return selectedProductId !== "";
    }
    return (
      productName.trim() !== "" &&
      productName.length <= PRODUCT_NAME_MAX_LENGTH &&
      productSlug.length <= PRODUCT_SLUG_MAX_LENGTH &&
      selectedCategory !== "" &&
      productDescription.length <= PRODUCT_DESCRIPTION_MAX_LENGTH &&
      productMetaTitle.length <= PRODUCT_META_TITLE_MAX_LENGTH &&
      productMetaDescription.length <= PRODUCT_META_DESCRIPTION_MAX_LENGTH
    );
  }, [
    productDescription.length,
    productMetaDescription.length,
    productMetaTitle.length,
    productMode,
    productSlug.length,
    selectedCategory,
    selectedProductId,
    productName,
  ]);

  const canProceedToStep3 = useCallback(() =>
    (() => {
      const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

      return variants.every((v) => {
        const uniquePriceTypes = new Set(v.prices.map((price) => price.type));

        return (
          v.name.trim() !== "" &&
          v.name.length <= VARIANT_NAME_MAX_LENGTH &&
          slugPattern.test(v.slug.trim()) &&
          v.slug.length <= VARIANT_SLUG_MAX_LENGTH &&
          v.sku.trim() !== "" &&
          v.sku.length <= VARIANT_SKU_MAX_LENGTH &&
          v.prices.length > 0 &&
          uniquePriceTypes.size === v.prices.length &&
          v.prices.every((p) => Number(p.value) > 0) &&
          v.attributes.every(
            (attribute) =>
              ((attribute.attributeSource ?? "existing") === "new"
                ? !!attribute.attributeName.trim() &&
                  !!(attribute.attributeSlug ?? "").trim() &&
                  !!(attribute.valueLabel ?? "").trim() &&
                  !!attribute.value.trim() &&
                  !!(attribute.valueSlug ?? "").trim()
                : !!attribute.attributeId &&
                  !!attribute.value.trim() &&
                  ((attribute.valueSource ?? "existing") === "new"
                    ? !!(attribute.valueSlug ?? "").trim()
                    : true)),
          )
        );
      });
    })(), [variants]);

  const state = useMemo<WizardState>(() => ({
    data,
    currentStep,
    productMode,
    selectedProductId,
    productDropdownOpen,
    productName,
    productDescription,
    productMetaTitle,
    productMetaDescription,
    productSlug,
    productSlugEdited,
    selectedCategory,
    selectedSubcategory,
    brandOptions,
    selectedBrand,
    newBrandName,
    newBrandLogoUrl,
    categoryDropdownOpen,
    subcategoryDropdownOpen,
    brandDropdownOpen,
    commonAttributes,
    variants,
    expandedVariant,
  }), [
    data,
    currentStep,
    productMode,
    selectedProductId,
    productDropdownOpen,
    productName,
    productDescription,
    productMetaTitle,
    productMetaDescription,
    productSlug,
    productSlugEdited,
    selectedCategory,
    selectedSubcategory,
    brandOptions,
    selectedBrand,
    newBrandName,
    newBrandLogoUrl,
    categoryDropdownOpen,
    subcategoryDropdownOpen,
    brandDropdownOpen,
    commonAttributes,
    variants,
    expandedVariant,
  ]);

  const actions = useMemo<WizardActions>(() => ({
    setCurrentStep,
    setProductMode,
    setSelectedProductId,
    setProductDropdownOpen,
    setProductName,
    setProductDescription,
    setProductMetaTitle,
    setProductMetaDescription,
    setProductSlug,
    setProductSlugEdited,
    setSelectedCategory,
    setSelectedSubcategory,
    setBrandOptions,
    setSelectedBrand,
    setNewBrandName,
    setNewBrandLogoUrl,
    setCategoryDropdownOpen,
    setSubcategoryDropdownOpen,
    setBrandDropdownOpen,
    setCommonAttributes,
    setVariants,
    setExpandedVariant,
    nextId,

    getSelectedProduct,
    getSelectedBrandName,
    getBaseVariantName,
    getAllowedAttributes,
    ensureVariantDefaults,

    addVariant,
    removeVariant,
    updateVariant,
    updateVariantName,
    updateVariantSlug,
    updateVariantSku,

    addPrice,
    removePrice,
    updatePrice,

    addImage,
    addImagesMany,
    copyImagesFromVariant,
    removeImage,
    updateImage,
    setPrimaryImage,

    addAttribute,
    removeAttribute,
    updateAttribute,
    upsertAttribute,
    upsertCommonAttribute,
    removeCommonAttribute,

    canProceedToStep2,
    canProceedToStep3,
  }), [
    setCurrentStep,
    setProductMode,
    setSelectedProductId,
    setProductDropdownOpen,
    setProductName,
    setProductDescription,
    setProductMetaTitle,
    setProductMetaDescription,
    setProductSlug,
    setProductSlugEdited,
    setSelectedCategory,
    setSelectedSubcategory,
    setBrandOptions,
    setSelectedBrand,
    setNewBrandName,
    setCategoryDropdownOpen,
    setSubcategoryDropdownOpen,
    setBrandDropdownOpen,
    setCommonAttributes,
    setVariants,
    setExpandedVariant,
    nextId,
    getSelectedProduct,
    getSelectedBrandName,
    getBaseVariantName,
    getAllowedAttributes,
    ensureVariantDefaults,
    addVariant,
    removeVariant,
    updateVariant,
    updateVariantName,
    updateVariantSlug,
    updateVariantSku,
    addPrice,
    removePrice,
    updatePrice,
    addImage,
    addImagesMany,
    copyImagesFromVariant,
    removeImage,
    updateImage,
    setPrimaryImage,
    addAttribute,
    removeAttribute,
    updateAttribute,
    upsertAttribute,
    upsertCommonAttribute,
    removeCommonAttribute,
    canProceedToStep2,
    canProceedToStep3,
  ]);

  const value = useMemo(() => ({ state, actions }), [state, actions]);

  return (
    <WizardContext.Provider value={value}>{children}</WizardContext.Provider>
  );
}
