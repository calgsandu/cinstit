import { unstable_cache } from "next/cache";
import { getWishlistSnapshot } from "@/features/commerce/server";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import { getTopProducts } from "../server/top-products";
import HomeProductRow from "./HomeProductRow";
import { withWishlistFlags } from "./home-product-wishlist";

const TOP_PRODUCTS_LIMIT = 10;

const getTopProductsCached = unstable_cache(
  () => getTopProducts(TOP_PRODUCTS_LIMIT),
  ["storefront-top-products"],
  { tags: [STOREFRONT_HOME_CACHE_TAG], revalidate: 300 },
);

export default async function ProductsTop() {
  const [topProducts, userId] = await Promise.all([
    getTopProductsCached(),
    getExistingEffectiveUserId(),
  ]);
  const wishlist = userId ? await getWishlistSnapshot(userId) : { items: [] };

  return (
    <HomeProductRow
      id="produse-top"
      title="Produse Top"
      href="/produse-top"
      linkLabel="Vezi toate"
      products={withWishlistFlags(topProducts, wishlist.items)}
      prioritizeImages
    />
  );
}
