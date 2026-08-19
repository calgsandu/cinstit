import type { HomeTopProduct } from "./ProductCard";

/** Marcheaza produsele de pe home care sunt deja in wishlist-ul vizitatorului. */
export const withWishlistFlags = (
  products: Omit<HomeTopProduct, "isWishlisted">[],
  wishlistItems: { variantId: number }[],
): HomeTopProduct[] => {
  const wishlistedIds = new Set(wishlistItems.map((item) => item.variantId));
  return products.map((product) => ({
    ...product,
    isWishlisted: wishlistedIds.has(Number(product.id)),
  }));
};
