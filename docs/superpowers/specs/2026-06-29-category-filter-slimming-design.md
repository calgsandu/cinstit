# Category Filter Slimming Design

## Goal

Keep category pages lighter by avoiding detailed attribute filters until the user
narrows the listing to a subcategory.

## Architecture

The category route continues to use server-side filtering and URL state. A broad
category URL without selected subcategories still supports price, product-state,
subcategory, and brand filters, but the server does not load attribute filter
definitions or attribute values for every subcategory in the category.

When the URL contains one or more valid `sub` values, the existing detailed
subcategory behavior remains: the server loads the linked filterable attributes,
the client renders them in the sidebar, and selected attribute filters continue
to navigate through URL state.

## Data Flow

1. Parse category query state.
2. Resolve the category and its valid subcategories.
3. Detect whether the request has at least one valid selected subcategory.
4. For broad category requests, clear attribute filters from the normalized query
   and skip attribute/link/value loading.
5. For subcategory requests, keep the existing attribute loading path.
6. Render the sidebar with price, product state, subcategories, and brands for
   broad categories; render detailed attributes only for subcategory context.

## Error Handling

Invalid `sub`, `attr`, or `range` query values are ignored. If no valid
subcategory is selected, the page behaves as a broad category page and strips
attribute filters from normalized state.

## Testing

Unit coverage should assert that the sidebar can be configured without attribute
sections while retaining price, product-state, subcategory, and brand sections.
Type checking and linting verify the server/client contract after the data
shape change.
