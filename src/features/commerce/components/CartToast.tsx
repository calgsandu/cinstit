"use client";

import Image from "next/image";
import Link from "next/link";
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Slide, ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import { formatPrice } from "@/lib/utils";

export function StorefrontToastProvider() {
  return (
    <ToastContainer
      position="bottom-right"
      autoClose={6000}
      hideProgressBar
      newestOnTop
      closeOnClick={false}
      pauseOnHover
      draggable
      theme="light"
      transition={Slide}
      icon={false}
      toastClassName="cart-toast"
    />
  );
}

type AddedItem = {
  title: string;
  image: string;
  price: number;
  quantity: number;
};

function AddedToCartBody({ title, image, price, quantity }: AddedItem) {
  const thumb = getCloudinaryPresetImageUrl(image, "cartThumb");

  return (
    <div className="w-full">
      <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700">
        <Check className="h-4 w-4" />
        Adăugat în coș
      </p>

      <div className="mt-3 flex items-center gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-cinstit-brown/10 bg-white">
          <Image
            src={thumb}
            alt={title}
            fill
            className="object-contain p-1"
            sizes="56px"
            unoptimized={thumb !== image}
          />
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 text-[0.9rem] font-semibold leading-snug text-cinstit-brown">
            {title}
          </p>
          <p className="mt-0.5 text-[0.85rem] font-bold text-cinstit-brown">
            {quantity > 1 ? `${quantity} × ` : ""}
            {formatPrice(price)} lei
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Link
          href="/checkout"
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-cinstit-brown px-3 text-[0.85rem] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
        >
          Finalizează
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/cart"
          className="inline-flex min-h-10 items-center justify-center rounded-full border border-cinstit-brown/15 px-3.5 text-[0.85rem] font-semibold text-cinstit-brown transition hover:bg-cinstit-main/20"
        >
          Vezi coșul
        </Link>
      </div>
    </div>
  );
}

/**
 * Pagina venita din cache-ul Cloudflare dupa un deploy cheama ID-uri de Server
 * Action care nu mai exista (POST -> 404). Reincarcam ocolind cache-ul, altfel
 * butonul pare mort. Orice alta eroare primeste un mesaj, nu tacere.
 */
export function handleStorefrontActionError(error: unknown, message: string) {
  if (unstable_isUnrecognizedActionError(error)) {
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(Date.now()));
    window.location.replace(url);
    return;
  }
  toast.error(message, { toastId: message });
}

export function showAddedToCartToast(item: AddedItem) {
  toast(<AddedToCartBody {...item} />, { toastId: `cart-${item.title}` });
}
