"use client";

import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Filter,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  AttributeAdminItem,
  AttributeAdminValue,
} from "@/features/admin-attributes/types";
import { useAttributesAdmin } from "@/features/admin-attributes/context/AttributesAdminContext";

type AttributesAdminListProps = {
  titleClassName: string;
};

export function AttributesAdminList({
  titleClassName,
}: AttributesAdminListProps) {
  const { filteredAttributes } = useAttributesAdmin();

  if (filteredAttributes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-16 text-cinstit-brown/50">
        <Layers className="w-16 h-16 mb-4" />
        <p className="text-lg font-medium">Nu exista atribute</p>
        <p className="text-sm">Adauga primul atribut pentru a incepe</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1">
      {filteredAttributes.map((attribute) => (
        <AttributeCard
          key={attribute.id}
          attribute={attribute}
          titleClassName={titleClassName}
        />
      ))}
    </div>
  );
}

type AttributeCardProps = {
  attribute: AttributeAdminItem;
  titleClassName: string;
};

function AttributeCard({ attribute, titleClassName }: AttributeCardProps) {
  const {
    expandedAttributeIds,
    toggleExpandedAttribute,
    openEditAttributeModal,
    openAddValueModal,
    deleteAttribute,
    restoreAttribute,
    hardDeleteAttribute,
    isActionPending,
  } = useAttributesAdmin();

  const isExpanded = expandedAttributeIds.includes(attribute.id);
  const isActive = attribute.isActive !== false;
  const inUse =
    attribute.linkedSubcategoriesCount > 0 || attribute.linkedVariantsCount > 0;
  const isDeletingAttribute = isActionPending("deleteAttribute", attribute.id);
  const isRestoringAttribute = isActionPending("restoreAttribute", attribute.id);
  const isHardDeletingAttribute = isActionPending(
    "hardDeleteAttribute",
    attribute.id,
  );

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden",
        !isActive && "opacity-80 grayscale-[0.35]",
      )}
    >
      <div
        className={cn(
          "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
          isExpanded
            ? "bg-cinstit-brown text-cinstit-secondary"
            : isActive
              ? "bg-white hover:bg-cinstit-highlight"
              : "bg-gray-100 text-gray-700",
        )}
      >
        <button
          onClick={() => toggleExpandedAttribute(attribute.id)}
          className="flex-1 min-w-0 text-left"
        >
          <div className="flex flex-col gap-2 min-w-0">
            <p
              className={cn(
                "text-xs tracking-wide font-bold",
                isExpanded
                  ? "text-cinstit-secondary/80"
                  : isActive
                    ? "text-cinstit-brown/50"
                    : "text-gray-600",
              )}
            >
              /{attribute.slug} • tip {attribute.valueType}
            </p>

            <div className="flex items-start md:items-center gap-3">
              <div
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                  !isActive
                    ? "bg-gray-200"
                    : isExpanded
                      ? "bg-cinstit-secondary/20"
                      : "bg-cinstit-highlight",
                )}
              >
                <Layers
                  className={cn(
                    "w-5 h-5",
                    !isActive
                      ? "text-gray-500"
                      : isExpanded
                        ? "text-cinstit-secondary"
                        : "text-cinstit-brown/70",
                  )}
                />
              </div>
              <div className="min-w-0">
                <h2
                  className={cn(
                    "text-xl text-cinstit-brown",
                    titleClassName,
                    isExpanded && "text-cinstit-secondary",
                    !isActive && "text-gray-700",
                  )}
                >
                  {attribute.name}
                </h2>
                {!isActive && (
                  <span className="inline-flex mt-1 text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-semibold">
                    Inactiv
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-sm font-bold",
                  isExpanded
                    ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "bg-cinstit-main text-cinstit-brown",
                )}
              >
                Valori: {attribute.values.length}
              </span>
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-sm font-bold",
                  isExpanded
                    ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "bg-cinstit-main text-cinstit-brown",
                )}
              >
                Subcategorii: {attribute.linkedSubcategoriesCount}
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <span
            className={cn(
              "px-3 py-1 rounded-full text-sm font-bold",
              inUse
                ? "bg-emerald-100 text-emerald-700"
                : "bg-cinstit-highlight text-cinstit-brown",
            )}
          >
            {inUse ? "In uz" : "Neasociat"}
          </span>
          {isActive ? (
            <>
              <button
                onClick={() => openAddValueModal(attribute)}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "hover:bg-cinstit-main text-cinstit-brown",
                )}
                title="Adauga valoare"
              >
                <Plus className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={() => openEditAttributeModal(attribute)}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "hover:bg-cinstit-highlight text-cinstit-brown",
                )}
                title="Editeaza atribut"
              >
                <Edit3 className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={() => deleteAttribute(attribute)}
                disabled={isDeletingAttribute}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-red-500/20 text-red-300"
                    : "hover:bg-red-100 text-red-500",
                  isDeletingAttribute && "opacity-50 cursor-not-allowed",
                )}
                title="Dezactiveaza atribut"
              >
                <Trash2 className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => restoreAttribute(attribute.id)}
                disabled={isRestoringAttribute}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-emerald-500/20 text-emerald-200"
                    : "hover:bg-emerald-100 text-emerald-700",
                  isRestoringAttribute && "opacity-50 cursor-not-allowed",
                )}
                title="Reactiveaza atribut"
              >
                <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={() => hardDeleteAttribute(attribute.id)}
                disabled={isHardDeletingAttribute}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-red-500/20 text-red-300"
                    : "hover:bg-red-100 text-red-600",
                  isHardDeletingAttribute && "opacity-50 cursor-not-allowed",
                )}
                title="Sterge definitiv atribut"
              >
                <Trash2 className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </>
          )}
          <button
            onClick={() => toggleExpandedAttribute(attribute.id)}
            className={cn(
              "p-2 rounded-full transition-colors",
              isExpanded
                ? "hover:bg-cinstit-secondary/20"
                : "hover:bg-cinstit-highlight",
            )}
          >
            {isExpanded ? (
              <ChevronUp className="w-6 h-6" strokeWidth={2.5} />
            ) : (
              <ChevronDown className="w-6 h-6" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>

      {isExpanded && <AttributeValuesSection attribute={attribute} />}
    </div>
  );
}

function AttributeValuesSection({
  attribute,
}: {
  attribute: AttributeAdminItem;
}) {
  const { openAddValueModal } = useAttributesAdmin();
  const isActive = attribute.isActive !== false;

  return (
    <div className="p-4 bg-cinstit-secondary/50 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
        <StatPill
          label="Subcategorii asociate"
          value={attribute.linkedSubcategoriesCount}
        />
        <StatPill
          label="Variante asociate"
          value={attribute.linkedVariantsCount}
        />
        <StatPill label="Valori" value={attribute.values.length} />
        <div className="bg-white rounded-xl px-3 py-2 border border-cinstit-brown/10 flex items-center justify-between">
          <span className="text-cinstit-brown/60 font-medium">Setari</span>
          <div className="flex items-center gap-2">
            {attribute.isFilterable && (
              <span className="inline-flex items-center gap-1 text-xs text-cinstit-brown bg-cinstit-highlight px-2 py-1 rounded-full">
                <Filter className="w-3 h-3" /> Filtrabil
              </span>
            )}
            {attribute.isVisible ? (
              <Eye className="w-4 h-4 text-cinstit-brown/60" />
            ) : (
              <EyeOff className="w-4 h-4 text-cinstit-brown/40" />
            )}
          </div>
        </div>
      </div>

      {attribute.values.length === 0 ? (
        <div className="text-center py-8 text-cinstit-brown/50 bg-white rounded-xl border border-cinstit-brown/10">
          Nu exista valori pentru acest atribut
          <div>
            {isActive && (
              <button
                onClick={() => openAddValueModal(attribute)}
                className="text-cinstit-brown underline text-sm mt-2"
              >
                Adauga prima valoare
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {attribute.values.map((value) => (
            <AttributeValueRow
              key={value.id}
              attribute={attribute}
              value={value}
            />
          ))}
        </div>
      )}

      {isActive && (
        <button
          onClick={() => openAddValueModal(attribute)}
          className="mt-2 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
        >
          <Plus className="w-4 h-4" />
          Adauga valoare
        </button>
      )}
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-xl px-3 py-2 border border-cinstit-brown/10">
      <p className="text-cinstit-brown/60 text-xs font-medium">{label}</p>
      <p className="text-cinstit-brown font-bold text-lg">{value}</p>
    </div>
  );
}

function AttributeValueRow({
  attribute,
  value,
}: {
  attribute: AttributeAdminItem;
  value: AttributeAdminValue;
}) {
  const {
    openEditValueModal,
    deleteValue,
    restoreValue,
    hardDeleteValue,
    isActionPending,
  } = useAttributesAdmin();
  const isActive = value.isActive !== false;
  const isDeletingValue = isActionPending("deleteValue", value.id);
  const isRestoringValue = isActionPending("restoreValue", value.id);
  const isHardDeletingValue = isActionPending("hardDeleteValue", value.id);

  return (
    <div
      className={cn(
        "grid grid-cols-12 gap-3 px-3 py-3 rounded-xl border items-center",
        isActive
          ? "bg-white border-cinstit-brown/10"
          : "bg-gray-100 border-gray-300 text-gray-700 opacity-80 grayscale-[0.35]",
      )}
    >
      <div className="col-span-5 md:col-span-4">
        <p
          className={cn(
            "font-bold",
            isActive ? "text-cinstit-brown" : "text-gray-700",
          )}
        >
          {value.label}
        </p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-semibold",
              isActive
                ? "bg-cinstit-highlight text-cinstit-brown"
                : "bg-gray-200 text-gray-700",
            )}
          >
            {value.value}
            {value.unit ? ` ${value.unit}` : ""}
          </span>
        </div>
      </div>
      <div className="col-span-4 md:col-span-4">
        <span
          className={cn(
            "text-xs font-mono px-2 py-1 rounded",
            isActive
              ? "text-cinstit-brown/60 bg-cinstit-secondary"
              : "text-gray-600 bg-gray-200",
          )}
        >
          /{value.slug}
        </span>
      </div>
      <div className="col-span-3 md:col-span-2 text-right md:text-center">
        <span
          className={cn(
            "inline-flex text-xs px-2 py-1 rounded-full font-medium",
            value.usageCount > 0
              ? "bg-amber-100 text-amber-700"
              : "bg-cinstit-highlight text-cinstit-brown",
          )}
        >
          {value.usageCount} uzari
        </span>
      </div>
      <div className="hidden md:flex md:col-span-2 justify-end gap-1">
        {isActive ? (
          <>
            <button
              onClick={() => openEditValueModal(attribute, value)}
              className="p-2 rounded-lg hover:bg-cinstit-highlight text-cinstit-brown transition-colors"
              title="Editeaza valoarea"
            >
              <Edit3 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => deleteValue(attribute, value)}
              disabled={isDeletingValue}
              className="p-2 rounded-lg hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Dezactiveaza valoarea"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => restoreValue(value.id)}
              disabled={isRestoringValue}
              className="p-2 rounded-lg hover:bg-emerald-100 text-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Reactiveaza valoarea"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => hardDeleteValue(value.id)}
              disabled={isHardDeletingValue}
              className="p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Sterge definitiv valoarea"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>
      <div className="col-span-12 md:hidden flex justify-end gap-1">
        {isActive ? (
          <>
            <button
              onClick={() => openEditValueModal(attribute, value)}
              className="p-2 rounded-lg hover:bg-cinstit-highlight text-cinstit-brown transition-colors"
              title="Editeaza valoarea"
            >
              <Edit3 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => deleteValue(attribute, value)}
              disabled={isDeletingValue}
              className="p-2 rounded-lg hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Dezactiveaza valoarea"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => restoreValue(value.id)}
              disabled={isRestoringValue}
              className="p-2 rounded-lg hover:bg-emerald-100 text-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Reactiveaza valoarea"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => hardDeleteValue(value.id)}
              disabled={isHardDeletingValue}
              className="p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Sterge definitiv valoarea"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
