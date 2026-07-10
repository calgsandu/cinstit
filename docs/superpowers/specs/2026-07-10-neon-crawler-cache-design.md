# Neon Scale-to-Zero Crawler Cache Design

**Date:** 2026-07-10

## Context

The production Neon compute was configured with scale-to-zero disabled and the
public health endpoint queried Postgres. Both issues are already fixed. Runtime
traffic inspection then showed repeated requests from Googlebot and AhrefsBot.
Because public storefront rendering performs Postgres reads, crawler traffic can
still reset Neon's five-minute inactivity timer even when there are no shoppers.

## Goals

- Keep Googlebot access intact for search indexing.
- Reject commercial crawlers that provide no storefront value, starting with
  AhrefsBot.
- Ensure repeated homepage crawler requests reuse cached public data instead of
  querying Postgres.
- Refresh cached data immediately after the corresponding application mutation.
- Keep user-specific wishlist and authentication data outside shared caches.

## Non-goals

- Caching cart, checkout, account, admin, or authenticated data.
- Blocking all bots or reducing Google visibility.
- Moving DNS or introducing an edge CDN.
- Caching every filtered category/search permutation in this change.

## Design

### Cache boundaries

A dependency-free cache tag module defines three tags:

- `catalog-navigation`: category and subcategory navigation shared across public
  pages.
- `storefront-home`: hero campaigns, storefront settings, game visibility, and
  top products.
- `storefront-leaderboard`: the public top-five game leaderboard.

The corresponding `unstable_cache` entries have no time-based `revalidate`
value. Crawler frequency therefore cannot cause periodic database refreshes.
Cache entries are repopulated once after a deployment or explicit invalidation.
The hero cache stores campaign definitions, not the time-dependent active subset;
the application filters cached definitions by `startsAt`, `endsAt`, and
`isEnabled` on every render. Scheduled transitions therefore remain accurate
without a database query.

User-specific wishlist state remains loaded per request and is merged with the
cached product payload only after the shared read completes.

### Invalidation flow

- Category and subcategory mutations invalidate `catalog-navigation`.
- Hero campaign and default-hero mutations invalidate `storefront-home`.
- Game settings and rule mutations invalidate `storefront-home`.
- A successfully finalized game session invalidates
  `storefront-leaderboard`.
- Product, variant, image, price, and stock mutations invalidate
  `storefront-home` because they can change the top-products payload.

Existing `revalidatePath` calls remain for UI refresh behavior. Tag invalidation
is added at the existing centralized mutation helpers where possible, and at
individual product mutation paths that currently bypass those helpers.

Hero campaign scheduling remains correct because time filtering runs outside the
cache and admin campaign changes bust the cached definitions.

### Bot policy

A small pure helper classifies explicitly blocked commercial crawler user-agent
tokens. Middleware returns `403` before rendering for blocked crawlers. The first
blocked token is `AhrefsBot`. Googlebot and ordinary clients are not blocked.

`robots.txt` also declares `Disallow: /` for AhrefsBot so compliant crawlers stop
requesting the site without relying only on runtime enforcement.

### Failure behavior

- A cache miss falls back to the existing database reader and stores its result.
- Database errors retain the existing request error behavior; no stale fallback
  is introduced.
- Invalidating a tag is safe even when no cache entry exists.
- Bot classification is case-insensitive and defaults to allow.

## Testing

- Source-level regression tests verify the shared caches have tags and no finite
  `revalidate` TTL.
- Tests verify each mutation surface references the correct cache tag.
- Pure tests verify AhrefsBot is blocked while Googlebot and normal browsers are
  allowed.
- The full game/catalog suite, ESLint, and a production build must pass.
- After deployment, repeated crawler traffic is observed without issuing an app
  request from the verification process; Neon metadata must eventually report
  the compute as idle when no real shopper activity occurs.

## Rollout

Deploy through the existing Coolify application using the one-worker Next.js
build configuration. Verify the production health response, application HTTP
status, crawler policy, and Neon compute state. Rollback is the prior Coolify
image if application verification fails.
