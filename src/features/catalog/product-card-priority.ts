export const CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT = 4;

export const shouldPrioritizeCategoryProductCard = (index: number) =>
  index >= 0 && index < CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT;
