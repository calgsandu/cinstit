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
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-base font-semibold text-cinstit-browndeschis">
                {snapshot.items.length} {snapshot.items.length === 1 ? "produs salvat" : "produse salvate"}
              </p>
              <WishlistClearButton />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
