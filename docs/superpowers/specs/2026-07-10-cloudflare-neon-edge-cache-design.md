# Cloudflare edge cache for Neon protection

## Goal

Put `cinstit.md` behind Cloudflare so anonymous storefront traffic, including
search crawlers, is served at the edge whenever possible instead of repeatedly
activating the Neon production compute.

## DNS and email

- Add `cinstit.md` to the existing Cloudflare account and import the current
  DNS zone before changing authoritative nameservers at IPHost.
- Preserve every imported Resend DNS record. Resend already verifies
  `cinstit.md` and sends transactional email successfully.
- Proxy only the web hostnames that point to the Coolify server
  (`65.21.183.108`).
- Add `mail.cinstit.md` as DNS-only at the same IP and change the existing
  priority-0 MX target from the proxied apex to `mail.cinstit.md`. This keeps
  any existing inbound SMTP routing off Cloudflare's HTTP proxy.
- Switch the IPHost nameservers to the two nameservers assigned by Cloudflare.
- Use Cloudflare SSL mode Full (strict), retaining the existing origin TLS
  certificate from Coolify.

## Cache boundary

Cloudflare will cache only anonymous `GET` and `HEAD` storefront requests for:

- `/`
- `/product/*`
- `/categorie/*`
- `/produse-top`

The cache rule must bypass any request carrying one of the user-state cookies:

- `__Secure-neon-auth.session_token`
- `neon-auth.session_token`
- `cart_user_id`

It must also bypass admin, API, authentication, account, cart, wishlist,
checkout, payment, and other non-catalog paths. The edge TTL applies only to
successful public responses; browser caching remains conservative.

## Invalidation

The application will receive a least-privilege Cloudflare API token and zone
identifier through Coolify secrets. Catalog, price, stock, and category
mutations will purge the affected Cloudflare URL or prefix in addition to the
existing Next.js tag invalidation. If Cloudflare is unavailable, the mutation
continues and logs a non-sensitive warning; it must not fail a sale or an admin
edit.

## Verification

1. Confirm public DNS uses Cloudflare nameservers and web responses have
   Cloudflare headers while `mail.cinstit.md` remains DNS-only.
2. Confirm Resend domain verification and an existing transactional email flow
   remain healthy.
3. Confirm anonymous product requests transition from `MISS` to `HIT` at the
   edge; authenticated and cart-bearing requests bypass cache.
4. Confirm product/category mutations purge the relevant cache entries.
5. Leave Neon untouched for over five minutes and confirm it can suspend unless
   genuinely used by uncached traffic.
