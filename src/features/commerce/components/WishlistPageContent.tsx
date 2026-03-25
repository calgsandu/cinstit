import Link from "next/link";
import { Heart } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import {
  ProductRecommendations,
  type HomeTopProduct,
} from "@/features/catalog";
import StorefrontProductCard from "@/features/catalog/components/StorefrontProductCard";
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
            <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-[50rem] space-y-4">
                <p className="section-kicker text-cinstit-browndeschis/78">
                  Favorite salvate
                </p>
                <h1 className="font-anton text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
                  Listă Favorite
                </h1>
                <p className="max-w-[54ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                  Păstrează aici produsele pe care vrei să le compari, să le urmărești
                  sau să le comanzi mai târziu.
                </p>
              </div>

              <WishlistClearButton />
            </Reveal>

            <Reveal delay={0.06} className="mb-6 flex items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/78">
                Produse salvate
              </p>
              <div className="rounded-full bg-cinstit-highlight/45 px-4 py-2 text-sm font-semibold text-cinstit-brown sm:text-base">
                {snapshot.items.length} {snapshot.items.length === 1 ? "produs" : "produse"} în listă
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {snapshot.items.map((item, index) => (
                <div key={item.variantId}>
                  <StorefrontProductCard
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
              <div className="mt-12">
                <ProductRecommendations products={recommendations} />
              </div>
            ) : null}
          </>
        ) : (
          <Reveal className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-6 py-16 text-center">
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
