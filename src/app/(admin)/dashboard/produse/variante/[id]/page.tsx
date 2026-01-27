"use client";

import { useState } from "react";
import { Anton } from "next/font/google";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  ArrowLeft,
  History,
  Image as ImageIcon,
  Layers3,
  Pencil,
  Plus,
  Save,
} from "lucide-react";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

const priceHistory = [
  { id: 1, type: "standard", value: 2000, currency: "MDL", date: "2025-10-01" },
  { id: 2, type: "promo", value: 1800, currency: "MDL", date: "2025-12-15" },
];

const stockHistory = [
  { id: 1, change: +10, reason: "import", date: "2025-10-01" },
  { id: 2, change: -3, reason: "comanda", date: "2026-01-10" },
];

export default function VariantDetailsPage() {
  const { isCollapsed } = useSidemenu();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [price, setPrice] = useState(1800);
  const [stock, setStock] = useState(7);
  const [images, setImages] = useState<string[]>([
    "/placeholder-iphone-orange.png",
    "/placeholder-iphone-blue.png",
  ]);

  const handleImagesUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const newImages = files.map((file) => URL.createObjectURL(file));
    setImages((prev) => [...prev, ...newImages]);
  };

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col gap-6 shadow-sm relative overflow-hidden",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed
            ? "md:col-start-2 md:col-end-13"
            : "md:col-start-4 md:col-end-13",
        )}
      >
        <div className="flex flex-col gap-3">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-cinstit-brown hover:underline w-fit"
          >
            <ArrowLeft className="w-5 h-5" />
            Inapoi la produse
          </button>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-wide text-cinstit-brown/70 font-semibold">
                Varianta #{id}
              </p>
              <h1 className={cn("text-3xl text-cinstit-brown", anton.className)}>
                Apple iPhone 17 Pro Max 1 TB Orange Cosmic
              </h1>
              <p className="text-cinstit-brown/60 font-medium">
                SKU: V2 • Status: Activ • Stoc curent: {stock} buc
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-cinstit-brown/30 text-cinstit-brown font-semibold hover:border-cinstit-brown transition-colors">
                <Pencil className="w-4 h-4" />
                Editeaza varianta
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors">
                <Save className="w-4 h-4" />
                Salveaza modificarile
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <section className="col-span-2 bg-white rounded-2xl border border-cinstit-brown/10 p-5 space-y-6">
            <header className="flex items-center justify-between">
              <div>
                <h2 className={cn("text-xl text-cinstit-brown", anton.className)}>
                  Preturi
                </h2>
                <p className="text-cinstit-brown/60 text-sm">
                  Ajusteaza pretul curent si revizuieste istoricul modificarilor
                </p>
              </div>
              <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-cinstit-highlight text-cinstit-brown font-semibold border border-cinstit-brown/20">
                <Plus className="w-4 h-4" />
                Nou pret
              </button>
            </header>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-semibold text-cinstit-brown/70">
                Pret curent (MDL)
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="border-2 border-cinstit-brown/20 rounded-xl px-4 py-3 font-medium text-lg text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
                />
              </label>

              <label className="flex flex-col gap-1 text-sm font-semibold text-cinstit-brown/70">
                Tip pret
                <select className="border-2 border-cinstit-brown/20 rounded-xl px-4 py-3 font-medium text-cinstit-brown focus:outline-none focus:border-cinstit-brown bg-white">
                  <option value="standard">Standard</option>
                  <option value="promo">Promo</option>
                  <option value="reducere">Reducere</option>
                </select>
              </label>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-cinstit-brown/70 flex items-center gap-2 text-sm uppercase">
                <History className="w-4 h-4" />
                Istoric preturi
              </h3>
              <div className="space-y-2">
                {priceHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between bg-cinstit-secondary/60 rounded-xl px-4 py-3 border border-cinstit-brown/10"
                  >
                    <div>
                      <p className="font-bold text-cinstit-brown">
                        {entry.value} {entry.currency}
                      </p>
                      <p className="text-xs text-cinstit-brown/60">
                        {entry.type.toUpperCase()} • {entry.date}
                      </p>
                    </div>
                    <button className="text-cinstit-brown/60 hover:text-cinstit-brown text-sm">
                      Reactualizeaza
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-cinstit-brown/10 p-5 space-y-6">
            <header>
              <h2 className={cn("text-xl text-cinstit-brown", anton.className)}>
                Stoc
              </h2>
              <p className="text-cinstit-brown/60 text-sm">
                Actualizeaza stocul si motiveaza modificarile
              </p>
            </header>

            <label className="flex flex-col gap-1 text-sm font-semibold text-cinstit-brown/70">
              Stoc curent (buc)
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="border-2 border-cinstit-brown/20 rounded-xl px-4 py-3 font-medium text-lg text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold text-cinstit-brown/70">
              Motiv modificare
              <select className="border-2 border-cinstit-brown/20 rounded-xl px-4 py-3 font-medium text-cinstit-brown focus:outline-none focus:border-cinstit-brown bg-white">
                <option value="manual">Manual</option>
                <option value="import">Import</option>
                <option value="comanda">Comanda</option>
                <option value="retur">Retur</option>
              </select>
            </label>

            <div className="space-y-3">
              <h3 className="font-semibold text-cinstit-brown/70 flex items-center gap-2 text-sm uppercase">
                <Layers3 className="w-4 h-4" />
                Istoric stoc
              </h3>
              <div className="space-y-2">
                {stockHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between bg-cinstit-secondary/60 rounded-xl px-4 py-3 border border-cinstit-brown/10"
                  >
                    <div>
                      <p className="font-bold text-cinstit-brown">
                        {entry.change > 0 ? "+" : ""}
                        {entry.change} buc
                      </p>
                      <p className="text-xs text-cinstit-brown/60">
                        {entry.reason.toUpperCase()} • {entry.date}
                      </p>
                    </div>
                    <button className="text-cinstit-brown/60 hover:text-cinstit-brown text-sm">
                      Actiune
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <section className="bg-white rounded-2xl border border-cinstit-brown/10 p-5 space-y-6">
          <header className="flex items-center justify-between">
            <div>
              <h2 className={cn("text-xl text-cinstit-brown", anton.className)}>
                Galerie imagini
              </h2>
              <p className="text-cinstit-brown/60 text-sm">
                Administreaza imaginile principale si secundare ale variantei
              </p>
            </div>
            <label className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-dashed border-cinstit-brown/40 text-cinstit-brown font-semibold cursor-pointer">
              <ImageIcon className="w-4 h-4" />
              Incarca imagini
              <input type="file" multiple className="hidden" onChange={handleImagesUpload} />
            </label>
          </header>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {images.map((image, index) => (
              <div
                key={image + index}
                className="relative h-44 bg-cinstit-secondary/70 border border-cinstit-brown/10 rounded-xl overflow-hidden"
              >
                <img src={image} alt={`Img ${index}`} className="object-cover w-full h-full" />
                <button className="absolute top-2 right-2 bg-white/80 rounded-full px-3 py-1 text-xs font-semibold text-cinstit-brown shadow">
                  Seteaza
                </button>
              </div>
            ))}
            <div className="h-44 border-2 border-dashed border-cinstit-brown/30 rounded-xl flex items-center justify-center text-cinstit-brown/60 flex-col gap-2">
              <Plus className="w-5 h-5" />
              <span className="text-sm font-semibold">Adauga imagine</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
