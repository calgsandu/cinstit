# Category Server Filtering Design

## Goal

Reduce category and subcategory response size and latency by moving pagination,
sorting, and filtering from the browser into PostgreSQL.

## Architecture

The category URL is the source of truth. It accepts `page`, `sort`, `sub`,
`brand`, product-state flags, price bounds, attribute value filters, and numeric
attribute ranges. The server validates these values, queries only the requested
24-product window, and returns filter aggregations plus the total result count.

The category page remains a server component. `CategoryPageClient` keeps the
current visual layout but navigates to a new URL when filters, sort order, or
page change. It no longer receives every product and every product attribute in
the category.

## Data Flow

1. Parse and normalize category search parameters.
2. Resolve category and optional subcategory.
3. Build reusable SQL predicates for category visibility and selected filters.
4. Query the matching variant count and the requested 24 variant IDs.
5. Load cards, current prices, images, stock, and selected product attributes
   only for those 24 IDs.
6. Load filter definitions and counts as aggregated rows.
7. Render the page and navigate through URL changes for subsequent filtering.

## Wishlist

Category rendering does not validate the Neon Auth session or load the complete
wishlist. Product cards start with an unselected heart and continue to support
wishlist mutations. This removes personalization from the expensive catalog
query path.

## Error Handling

Invalid page numbers, sort values, booleans, prices, IDs, or ranges are ignored
or clamped to safe defaults. A missing category renders the existing not-found
state. A missing subcategory falls back to the category view.

## Testing

Unit tests cover parameter parsing, normalization, and URL generation. Type
checking and the production build verify the server/client contract. Production
HTTP measurements compare response size and latency for a large category and a
subcategory before and after the change.
