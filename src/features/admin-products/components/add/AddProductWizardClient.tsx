"use client";

import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { Package, Layers, Check } from "lucide-react";
import {
  AddProductWizardProvider,
  useAddProductWizard,
} from "@/features/admin-products/components/add/AddProductWizardContext";
import { StepProduct } from "@/features/admin-products/components/add/StepProduct";
import { StepVariants } from "@/features/admin-products/components/add/StepVariants";
import { StepReview } from "@/features/admin-products/components/add/StepReview";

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
      attributes: {
        attributeId: string;
        attributeName: string;
        attributeSlug?: string;
        attributeSource?: "existing" | "new";
        valueId?: string;
        valueLabel?: string;
        valueSlug?: string;
        valueSource?: "existing" | "new";
        valueType?: "text" | "color" | "number" | "boolean";
        isFilterable?: boolean;
        isVisible?: boolean;
        isCommon?: boolean;
        value: string;
      }[];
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

type AddProductWizardClientProps = {
  data: WizardData;
};

const steps = [
  { number: 1, title: "Produs", icon: Package },
  { number: 2, title: "Variante", icon: Layers },
  { number: 3, title: "Confirmare", icon: Check },
];

function WizardLayout() {
  const { state, actions } = useAddProductWizard();

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-x-hidden overflow-y-visible">
        <div className="mb-8">
          <h1 className={cn("text-3xl text-cinstit-brown mb-2", "font-anton")}>
            Adauga Produs
          </h1>
          <p className="text-cinstit-brown/70 font-medium">
            Adauga un produs nou sau variante la un produs existent
          </p>
        </div>

        <div className="flex items-center justify-center mb-8">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <button
                onClick={() => {
                  if (step.number === 1) actions.setCurrentStep(1);
                  else if (step.number === 2 && actions.canProceedToStep2())
                    actions.setCurrentStep(2);
                  else if (
                    step.number === 3 &&
                    actions.canProceedToStep2() &&
                    actions.canProceedToStep3()
                  )
                    actions.setCurrentStep(3);
                }}
                className={cn(
                  "flex items-center gap-3 px-4 py-2 rounded-full transition-all duration-200",
                  state.currentStep === step.number
                    ? "bg-cinstit-brown text-cinstit-secondary"
                    : state.currentStep > step.number
                      ? "bg-cinstit-main text-cinstit-brown"
                      : "bg-cinstit-highlight text-cinstit-brown/50",
                )}
              >
                <step.icon className="w-5 h-5" strokeWidth={2.5} />
                <span
                  className={cn("font-bold hidden sm:inline", "font-anton")}
                >
                  {step.title}
                </span>
              </button>
              {index < steps.length - 1 && (
                <span className="text-cinstit-brown/30 mx-2">→</span>
              )}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-visible">
          {state.currentStep === 1 && <StepProduct />}
          {state.currentStep === 2 && <StepVariants />}
          {state.currentStep === 3 && <StepReview />}
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}

export function AddProductWizardClient({ data }: AddProductWizardClientProps) {
  return (
    <AddProductWizardProvider data={data}>
      <WizardLayout />
    </AddProductWizardProvider>
  );
}
