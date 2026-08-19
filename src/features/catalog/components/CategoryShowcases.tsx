import { unstable_cache } from "next/cache";
import { getWishlistSnapshot } from "@/features/commerce/server";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import { getHomeCategoryShowcases } from "../server/top-products";
import HomeProductRow from "./HomeProductRow";
import { withWishlistFlags } from "./home-product-wishlist";

const PRODUCTS_PER_CATEGORY = 10;

const getHomeCategoryShowcasesCached = unstable_cache(
  () => getHomeCategoryShowcases(PRODUCTS_PER_CATEGORY),
  ["storefront-category-showcases"],
  { tags: [STOREFRONT_HOME_CACHE_TAG], revalidate: 300 },
);

export default async function CategoryShowcases() {
  const [showcases, userId] = await Promise.all([
    getHomeCategoryShowcasesCached(),
    getExistingEffectiveUserId(),
  ]);
  if (showcases.length === 0) return null;

  const wishlist = userId ? await getWishlistSnapshot(userId) : { items: [] };

  return (
    <>
      {showcases.map((showcase, index) => (
        <HomeProductRow
          key={showcase.id}
          flipDecor={index % 2 === 0}
          title={showcase.name}
          href={`/categorie/${showcase.slug}`}
              products={withWishlistFlags(showcase.products, wishlist.items)}
        />
      ))}
    </>
  );
}
