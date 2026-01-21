"use client";

import { useState } from "react";
import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import { Search, ChevronDown, ChevronUp } from "lucide-react";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

// Mock Data
type ProductVariant = {
  id: string;
  image: string;
  name: string;
  stock: number;
  price: number;
};

type Product = {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  brand: string;
  variants: ProductVariant[];
};

const products: Product[] = [
  {
    id: "1",
    name: "Apple Airpods Pro (2nd Generation)",
    category: "Electronice",
    subcategory: "Casti",
    brand: "Apple",
    variants: [
      {
        id: "v1",
        image: "/placeholder-airpods.png",
        name: "Apple Airpods Pro (2nd Generation) White",
        stock: 15,
        price: 1200,
      },
    ],
  },
  {
    id: "2",
    name: "Apple iPhone 17 Pro Max",
    category: "Electronice",
    subcategory: "Telefoane",
    brand: "Apple",
    variants: [
      {
        id: "v2",
        image: "/placeholder-iphone-orange.png",
        name: "Apple iPhone 17 Pro Max 1 TB Orange Cosmic",
        stock: 7,
        price: 24500,
      },
      {
        id: "v3",
        image: "/placeholder-iphone-blue.png",
        name: "Apple iPhone 17 Pro Max 256GB Deep Blue",
        stock: 12,
        price: 20750,
      },
    ],
  },
  {
    id: "3",
    name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA',
    category: "Electronice",
    subcategory: "Laptopuri",
    brand: "Asus",
    variants: [
      {
        id: "v4",
        image: "/placeholder-asus.png",
        name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA Grey',
        stock: 5,
        price: 35000,
      },
    ],
  },
  
];

export default function ProductsPage() {
  const { isCollapsed } = useSidemenu();
  const [expandedRows, setExpandedRows] = useState<string[]>([]);

  const toggleRow = (id: string) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id]
    );
  };

  return (
    <div className={cn(
      "min-h-screen grid gap-4 transition-all duration-300",
      "grid-cols-12 auto-rows-auto",
      "md:grid-rows-11"
    )}>
      
      {/* DIV1 - SIDEMENU */}
      <div className={cn(
        "transition-all duration-300 row-span-2",
        isCollapsed ? "col-span-2" : "col-span-12",
        "md:row-start-1 md:row-end-6 md:col-start-1", // Span full height on desktop
        isCollapsed 
          ? "md:col-end-2"
          : "md:col-end-4"
      )}>
        <Sidemenu />
      </div>

      {/* DIV2 - CONTENT */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-hidden",
        isCollapsed ? "col-span-10" : "col-span-12",
        "md:row-start-1 md:row-end-6", // Span full height on desktop
        isCollapsed 
          ? "md:col-start-2 md:col-end-13"
          : "md:col-start-4 md:col-end-13"
      )}>
        
        {/* Header Section: Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          {/* Search Input */}
          <div className="relative flex-1">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
              <Search className="w-6 h-6 stroke-[2.5px]" />
            </div>
            <input 
              type="text" 
              className="w-full bg-cinstit-secondary border-2 border-cinstit-brown rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:ring-2 focus:ring-cinstit-brown/20 font-medium"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0">
            {["Brand", "Categorie", "Subcategorie"].map((filter) => (
              <button 
                key={filter}
                className="flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold whitespace-nowrap hover:bg-cinstit-brown/90 transition-colors"
              >
                <span className={anton.className}>{filter}</span>
                <ChevronDown className="w-5 h-5 stroke-[3px]" />
              </button>
            ))}
          </div>
        </div>

        {/* Products Table */}
        <div className="flex-1 overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Table Header */}
            <div className="bg-cinstit-brown text-white rounded-t-2xl grid grid-cols-12 px-6 py-4 mb-2">
              <div className={cn("col-span-4 font-bold text-center", anton.className)}>Nume</div>
              <div className={cn("col-span-3 font-bold text-center", anton.className)}>Categorie</div>
              <div className={cn("col-span-3 font-bold text-center", anton.className)}>Subcategorie</div>
              <div className={cn("col-span-1 font-bold text-center", anton.className)}>Brand</div>
              <div className={cn("col-span-1 font-bold text-center", anton.className)}>Variante</div>
            </div>

            {/* Table Body */}
            <div className="space-y-2">
              {products.map((product) => {
                const isExpanded = expandedRows.includes(product.id);
                
                return (
                  <div key={product.id} className="flex flex-col">
                    {/* Main Row */}
                    <div className={cn(
                      "grid grid-cols-12 px-6 py-4 items-center bg-cinstit-secondary border-2 border-transparent hover:border-cinstit-brown/20 transition-all duration-200",
                      isExpanded ? "bg-cinstit-highlight rounded-t-2xl border-cinstit-brown" : "bg-cinstit-secondary rounded-2xl"
                    )}>
                      <div className="col-span-4 font-bold text-cinstit-brown truncate pr-4">{product.name}</div>
                      <div className="col-span-3 font-bold text-cinstit-brown text-center">{product.category}</div>
                      <div className="col-span-3 font-bold text-cinstit-brown text-center">{product.subcategory}</div>
                      <div className="col-span-1 font-bold text-cinstit-brown text-center">{product.brand}</div>
                      <div className="col-span-1 flex justify-center">
                        <button 
                          onClick={() => toggleRow(product.id)}
                          className="p-1 rounded-full hover:bg-black/10 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-6 h-6 text-cinstit-brown stroke-[3px]" />
                          ) : (
                            <ChevronDown className="w-6 h-6 text-cinstit-brown stroke-[3px]" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Content (Variants) */}
                    {isExpanded && (
                      <div className="bg-cinstit-brown rounded-b-2xl p-4 -mt-[2px] border-2 border-cinstit-brown border-t-0 relative z-10">
                        {/* Variants Header */}
                        <div className="grid grid-cols-12 px-4 py-2 text-cinstit-secondary border-cinstit-highlight mb-2">
                          <div className={cn("col-span-2 text-center font-bold", anton.className)}>Poza</div>
                          <div className={cn("col-span-5 text-center font-bold", anton.className)}>Nume</div>
                          <div className={cn("col-span-1 text-center font-bold", anton.className)}>Stoc</div>
                          <div className={cn("col-span-2 text-center font-bold", anton.className)}>Cantitate</div>
                          <div className={cn("col-span-2 text-center font-bold", anton.className)}>Pret</div>
                        </div>

                        {/* Variants List */}
                        <div className="space-y-2">
                          {product.variants.map((variant) => {
                            // Determine stock status color
                            const getStockColor = (stock: number) => {
                              if (stock > 5) return "bg-green-500";
                              if (stock > 0) return "bg-orange-500";
                              return "bg-red-500";
                            };

                            return (
                              <div key={variant.id} className="grid grid-cols-12 px-4 py-5 items-center bg-cinstit-highlight rounded-xl text-cinstit-brown">
                                <div className="col-span-2 flex justify-center">
                                  <div className="w-20 h-20 bg-white flex items-center justify-center overflow-hidden border border-cinstit-brown/20 aspect-square">
                                    {/* Placeholder for image - will be replaced with Next.js Image component */}
                                    <div className="w-full h-full bg-gray-200 flex items-center justify-center text-xs text-gray-500">Img</div>
                                  </div>
                                </div>
                                <div className="col-span-5 font-bold text-sm px-2 text-center">{variant.name}</div>
                                <div className="col-span-1 flex justify-center items-center">
                                  <div className={cn("w-4 h-4 rounded-full", getStockColor(variant.stock))} />
                                </div>
                                <div className="col-span-2 text-center font-bold text-lg">{variant.stock}</div>
                                <div className={cn("col-span-2 text-center font-bold text-lg", anton.className)}>
                                  {variant.price.toLocaleString()} LEI
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
