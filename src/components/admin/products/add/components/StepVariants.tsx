"use client";

import { useState } from "react";
import {
  Tag,
  Trash2,
  ChevronDown,
  Plus,
  Sparkles,
  Star,
  Eye,
  DollarSign,
  Box,
  Image as ImageIcon,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAddProductWizard } from "@/components/admin/products/add/AddProductWizardContext";
import { uploadImageFile } from "@/lib/client/upload-image";

export function StepVariants() {
  const { state, actions } = useAddProductWizard();
  const { data } = state;
  const [uploadingImageKey, setUploadingImageKey] = useState<string | null>(
    null,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {state.variants.map((variant, index) => (
        <div
          key={variant.id}
          className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden"
        >
          <div
            className={cn(
              "w-full flex items-center justify-between px-6 py-4 transition-colors",
              state.expandedVariant === variant.id
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main",
            )}
          >
            <button
              type="button"
              onClick={() =>
                actions.setExpandedVariant(
                  state.expandedVariant === variant.id ? "" : variant.id,
                )
              }
              className="flex items-center justify-between gap-3 flex-1 text-left"
            >
              <div className="flex items-center gap-3">
                <Tag className="w-5 h-5" strokeWidth={2.5} />
                <span className={cn("text-lg", "font-anton")}>
                  {variant.name?.trim()
                    ? variant.name
                    : `Varianta ${index + 1}`}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "w-5 h-5 transition-transform",
                  state.expandedVariant === variant.id && "rotate-180",
                )}
              />
            </button>
            {state.variants.length > 1 && (
              <button
                type="button"
                onClick={() => actions.removeVariant(variant.id)}
                className="p-2 rounded-full hover:bg-red-500/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {state.expandedVariant === variant.id && (
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      "font-anton",
                    )}
                  >
                    Nume varianta *
                  </label>
                  <input
                    type="text"
                    value={variant.name}
                    onChange={(e) =>
                      actions.updateVariantName(variant.id, e.target.value)
                    }
                    placeholder={`ex: ${actions.getBaseVariantName()} 256GB Negru`}
                    className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      "font-anton",
                    )}
                  >
                    Slug Varianta *
                  </label>
                  <input
                    type="text"
                    value={variant.slug}
                    onChange={(e) =>
                      actions.updateVariantSlug(variant.id, e.target.value)
                    }
                    placeholder="generat automat din nume"
                    className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                  />
                  <p className="mt-2 text-xs text-cinstit-brown/60">
                    {variant.slugEdited
                      ? "Slug editat manual (nu mai urmareste numele)."
                      : "Slug generat automat din nume."}
                  </p>
                </div>
                <div>
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      "font-anton",
                    )}
                  >
                    SKU
                  </label>
                  <input
                    type="text"
                    value={variant.sku}
                    onChange={(e) =>
                      actions.updateVariantSku(variant.id, e.target.value)
                    }
                    placeholder="ex: APPL-IP17PM-256-BLK"
                    className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                  />
                  <p className="mt-2 text-xs text-cinstit-brown/60">
                    {variant.skuEdited
                      ? "SKU editat manual (nu mai urmareste numele)."
                      : "SKU generat automat din nume."}
                  </p>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 block",
                    "font-anton",
                  )}
                >
                  Optiuni
                </label>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isActive: !variant.isActive,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isActive
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Eye className="w-4 h-4" />
                    Activa
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isNew: !variant.isNew,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isNew
                        ? "bg-cinstit-blue border-cinstit-blue text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Sparkles className="w-4 h-4" />
                    Nou
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isTop: !variant.isTop,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isTop
                        ? "bg-cinstit-main border-cinstit-main text-cinstit-brown"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Star className="w-4 h-4" />
                    Top
                  </button>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <Box className="w-4 h-4" />
                  Stoc Initial
                </label>
                <input
                  type="number"
                  value={variant.stock}
                  onChange={(e) =>
                    actions.updateVariant(variant.id, { stock: e.target.value })
                  }
                  placeholder="0"
                  min="0"
                  className="w-full md:w-48 px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                />
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <DollarSign className="w-4 h-4" />
                  Preturi *
                </label>
                <div className="space-y-3">
                  {variant.prices.map((price) => (
                    <div
                      key={price.id}
                      className="flex flex-wrap items-center gap-3"
                    >
                      <input
                        type="number"
                        value={price.value}
                        onChange={(e) =>
                          actions.updatePrice(variant.id, price.id, {
                            value: e.target.value,
                          })
                        }
                        placeholder="0.00"
                        step="0.01"
                        className="flex-1 min-w-[150px] px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                      />
                      <select
                        value={price.type}
                        onChange={(e) =>
                          actions.updatePrice(variant.id, price.id, {
                            type: e.target.value as
                              | "standard"
                              | "reducere"
                              | "promo",
                          })
                        }
                        className="px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium focus:outline-none focus:border-cinstit-brown transition-colors"
                      >
                        <option value="standard">Standard</option>
                        <option value="reducere">Reducere</option>
                        <option value="promo">Promo</option>
                      </select>
                      <span className="text-cinstit-brown font-bold">MDL</span>
                      {variant.prices.length > 1 && (
                        <button
                          onClick={() =>
                            actions.removePrice(variant.id, price.id)
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => actions.addPrice(variant.id)}
                    className="flex items-center gap-2 text-cinstit-brown/70 hover:text-cinstit-brown font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adauga pret
                  </button>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 block",
                    "font-anton",
                  )}
                >
                  Atribute
                </label>
                <div className="space-y-3">
                  {variant.attributes.map((attr) => {
                    const attrDef = data.attributes.find(
                      (a) => a.id === attr.attributeId,
                    );
                    return (
                      <div
                        key={attr.attributeId}
                        className="flex flex-wrap items-center gap-3"
                      >
                        <span className="w-24 text-cinstit-brown font-bold">
                          {attr.attributeName}
                        </span>
                        <select
                          value={attr.value}
                          onChange={(e) =>
                            actions.updateAttribute(
                              variant.id,
                              attr.attributeId,
                              e.target.value,
                            )
                          }
                          className="flex-1 min-w-[150px] px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium focus:outline-none focus:border-cinstit-brown transition-colors"
                        >
                          <option value="">Selecteaza...</option>
                          {attrDef?.values.map((val) => (
                            <option key={val} value={val}>
                              {val}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            actions.removeAttribute(
                              variant.id,
                              attr.attributeId,
                            )
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap gap-2">
                    {data.attributes
                      .filter(
                        (a) =>
                          !variant.attributes.some(
                            (va) => va.attributeId === a.id,
                          ),
                      )
                      .map((attr) => (
                        <button
                          key={attr.id}
                          onClick={() =>
                            actions.addAttribute(variant.id, attr.id)
                          }
                          className="flex items-center gap-1 px-3 py-1.5 bg-cinstit-highlight text-cinstit-brown rounded-full text-sm font-medium hover:bg-cinstit-main transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          {attr.name}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <ImageIcon className="w-4 h-4" />
                  Imagini
                </label>
                <div className="space-y-3">
                  {variant.images.map((image) => (
                    <div
                      key={image.id}
                      className="flex flex-wrap items-center gap-3 p-4 bg-cinstit-secondary rounded-xl"
                    >
                      <div className="relative w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border-2 border-cinstit-brown/20">
                        {image.url ? (
                          <img
                            src={image.url}
                            alt={image.alt}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-[200px] space-y-2">
                        <input
                          type="text"
                          value={image.url}
                          onChange={(e) =>
                            actions.updateImage(variant.id, image.id, {
                              url: e.target.value,
                            })
                          }
                          placeholder="URL imagine"
                          className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                        />
                        <input
                          type="text"
                          value={image.alt}
                          onChange={(e) =>
                            actions.updateImage(variant.id, image.id, {
                              alt: e.target.value,
                            })
                          }
                          placeholder="Text alternativ (alt)"
                          className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="px-3 py-1.5 border border-cinstit-brown/30 rounded-lg text-xs font-semibold text-cinstit-brown cursor-pointer hover:bg-cinstit-highlight transition-colors">
                            Incarca fisier
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                const input = event.currentTarget;

                                const uploadKey = `${variant.id}:${image.id}`;
                                setUploadError(null);
                                setUploadingImageKey(uploadKey);

                                void (async () => {
                                  try {
                                    const { url } = await uploadImageFile(file, {
                                      folder: "e-cinstit/products/variants",
                                    });
                                    actions.updateImage(variant.id, image.id, {
                                      url,
                                      alt: image.alt || file.name,
                                    });
                                  } catch (error) {
                                    setUploadError(
                                      error instanceof Error
                                        ? error.message
                                        : "Nu s-a putut incarca imaginea.",
                                    );
                                  } finally {
                                    setUploadingImageKey(null);
                                    input.value = "";
                                  }
                                })();
                              }}
                            />
                          </label>
                          {uploadingImageKey === `${variant.id}:${image.id}` && (
                            <span className="text-xs text-cinstit-brown/70">
                              Upload in Cloudinary...
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            actions.setPrimaryImage(variant.id, image.id)
                          }
                          className={cn(
                            "px-3 py-1.5 rounded-full text-sm font-bold transition-all",
                            image.isPrimary
                              ? "bg-cinstit-main text-cinstit-brown"
                              : "bg-gray-200 text-gray-600 hover:bg-gray-300",
                          )}
                        >
                          {image.isPrimary
                            ? "Principala"
                            : "Seteaza principala"}
                        </button>
                        <button
                          onClick={() =>
                            actions.removeImage(variant.id, image.id)
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => actions.addImage(variant.id)}
                    className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-medium"
                  >
                    <Upload className="w-5 h-5" />
                    Adauga imagine
                  </button>
                  {uploadError && (
                    <p className="text-sm text-red-500">{uploadError}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      <button
        onClick={actions.addVariant}
        className="flex items-center gap-2 px-6 py-4 border-2 border-dashed border-cinstit-brown/30 rounded-2xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-bold"
      >
        <Plus className="w-5 h-5" strokeWidth={3} />
        <span className={"font-anton"}>Adauga alta varianta</span>
      </button>

      <div className="flex justify-between">
        <button
          onClick={() => actions.setCurrentStep(1)}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200",
            "font-anton",
          )}
        >
          Inapoi
        </button>
        <button
          onClick={() => actions.setCurrentStep(3)}
          disabled={!actions.canProceedToStep3()}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
            "font-anton",
            actions.canProceedToStep3()
              ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
              : "bg-gray-300 text-gray-500 cursor-not-allowed",
          )}
        >
          Continua
        </button>
      </div>
    </div>
  );
}
