# Canonical Sitemap and Codelix Proxy Design

## Goal

Keep Cinstit search metadata on its public canonical domain and route Codelix web traffic through Cloudflare without changing its Vercel origin or email delivery records.

## Cinstit

`robots.txt` must always publish `https://cinstit.md/sitemap.xml`, including Docker builds that intentionally use `https://stub.app.local` for application runtime variables. A regression test will run with the stub environment and assert the canonical sitemap value.

## Codelix

Only the apex `A` record and `www` `CNAME` become Cloudflare-proxied. MX and TXT records remain DNS-only. Vercel remains the origin. After propagation, verify DNS, TLS, homepage, favicon, redirects, response headers, and the preservation of email records.

## Rollback

If proxied traffic fails, return the apex and `www` records to DNS-only; no origin or mail changes are needed.
