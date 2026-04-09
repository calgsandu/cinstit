import Link from "next/link";
import { Heart } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import {
  ProductCard,
  ProductRecommendations,
  type HomeTopProduct,
} from "@/features/catalog";
import type { WishlistSnapshot } from "@/features/commerce/server/wishlist";
import WishlistClearButton from "@/features/commerce/components/WishlistClearButton";

type WishlistPageContentProps = {
  snapshot: WishlistSnapshot;
  recommendations?: HomeTopProduct[];
};

export default function WishlistPageContent({
  snapshot,
  recommendations = [],
}: WishlistPageContentProps) {
  const hasItems = snapshot.items.length > 0;

  return (
    <MotionProvider>
      <>
        {hasItems ? (
          <>
            <Reveal delay={0.06} className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/78">
                Produse salvate
              </p>
              <div className="ml-auto flex w-full items-center justify-between gap-3 sm:ml-0 sm:w-auto sm:justify-end">
                <WishlistClearButton />
                <div className="shrink-0 rounded-full bg-cinstit-highlight/45 px-3 py-2 text-sm font-semibold text-cinstit-brown sm:px-4 sm:text-base">
                  {snapshot.items.length} {snapshot.items.length === 1 ? "produs" : "produse"} în listă
                </div>
              </div>
            </Reveal>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 2xl:grid-cols-4">
              {snapshot.items.map((item, index) => (
                <div key={item.variantId}>
                  <ProductCard
                    product={{
                      id: String(item.variantId),
                      title: item.title,
                      price: item.price,
                      oldPrice: item.oldPrice,
                      image: item.image,
                      isNew: item.isNew,
                      isDiscounted: item.isDiscounted,
                      slug: item.slug,
                      isWishlisted: true,
                    }}
                    priority={index < 4}
                    refreshOnWishlistChange
                  />
                </div>
              ))}
            </div>

            {recommendations.length > 0 ? (
              <div className="mt-16 md:mt-20">
                <ProductRecommendations products={recommendations} />
              </div>
            ) : null}
          </>
        ) : (
          <Reveal className="px-6 py-16 text-center">
            <Heart className="mx-auto mb-6 h-20 w-20 text-cinstit-browndeschis/75" />
            <p className="mb-4 text-3xl font-bold text-cinstit-brown">
              Lista ta de Favorite este goală
            </p>
            <p className="mb-8 text-lg text-cinstit-browndeschis">
              Adaugă produse la Favorite pentru a le salva aici.
            </p>
            <Link
              href="/#categorii"
              className="inline-flex min-h-[3.5rem] items-center rounded-full bg-cinstit-brown px-8 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
            >
              Explorează produsele
            </Link>
          </Reveal>
        )}
      </>
    </MotionProvider>
  );
}
