# Canonical Sitemap and Codelix Proxy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish Cinstit's canonical sitemap in robots.txt and proxy Codelix web traffic through Cloudflare.

**Architecture:** Cinstit uses an explicit canonical public URL for crawler metadata so Docker build stubs cannot leak into generated output. Codelix keeps Vercel as origin while Cloudflare proxies only HTTP host records; mail DNS remains untouched.

**Tech Stack:** Next.js metadata routes, Node test runner, Cloudflare DNS, Vercel.

## Global Constraints

- Keep `https://cinstit.md` as the crawler-facing canonical origin.
- Do not modify Codelix MX or TXT records.
- Preserve Vercel as the Codelix origin.

---

### Task 1: Cinstit canonical sitemap

**Files:**
- Modify: `src/app/robots.ts`
- Modify: `tsconfig.game-tests.json`
- Create: `tests/catalog/robots.test.ts`

**Interfaces:**
- Consumes: Next.js `MetadataRoute.Robots`.
- Produces: `robots().sitemap === "https://cinstit.md/sitemap.xml"` regardless of `APP_URL`.

- [ ] Add a regression test that asserts the canonical sitemap.
- [ ] Run it with `APP_URL=https://stub.app.local` and confirm the existing implementation fails.
- [ ] Replace the environment-derived sitemap origin with the canonical public origin.
- [ ] Run the regression suite, lint, and production build.
- [ ] Deploy and verify the public robots and sitemap endpoints.

### Task 2: Codelix Cloudflare proxy

**Files:**
- No repository files.
- Modify Cloudflare DNS records for `codelixstudio.com` apex and `www` only.

**Interfaces:**
- Consumes: existing apex Vercel IP and `www` Vercel CNAME.
- Produces: proxied HTTPS traffic with Vercel retained as origin.

- [ ] Record the existing web and mail DNS state.
- [ ] Enable Cloudflare proxy for apex and `www`.
- [ ] Verify public DNS and Cloudflare response headers.
- [ ] Verify TLS, homepage, canonical URL, favicon, and `www` redirect.
- [ ] Verify MX and TXT records remain present.
