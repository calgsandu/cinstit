# e-cinstit

E-commerce platform pentru Cinstit — Next.js 16, React 19, PostgreSQL self-hosted, MAIB hosted checkout.

---

## Stack

| Layer | Tehnologie |
|---|---|
| Framework | Next.js 16 App Router |
| Auth | Better Auth self-hosted, peste schema `neon_auth` |
| DB | PostgreSQL 17 pe Contabo (Coolify) + Drizzle ORM |
| Payments | MAIB hosted checkout (v1/pay) |
| Images | Cloudinary |
| Email | Resend |
| Styling | Tailwind CSS v4 |

---

## Dezvoltare locală

```bash
cp .env.example .env   # completează variabilele obligatorii
pnpm install
pnpm dev
```

Aplică migrările DB:

```bash
pnpm db:push
```

---

## Variabile de mediu obligatorii

Toate variabilele sunt documentate în `.env.example`. Cele marcate mai jos sunt **obligatorii** în producție:

```bash
# Core
DATABASE_URL=
BETTER_AUTH_SECRET=                # min 32 caractere
GOOGLE_CLIENT_ID=                  # OAuth Google; fara el, login-ul social e dezactivat
GOOGLE_CLIENT_SECRET=
NEON_USERS_TABLE=neon_auth.user
APP_URL=https://cinstit.md
NEXT_PUBLIC_APP_URL=https://cinstit.md

# Rate limiting — IP-ul clientului de încredere
TRUSTED_CLIENT_IP_HEADER=          # ex: x-forwarded-for, cf-connecting-ip

# Sesiuni & token-uri
PAYMENT_RESULT_TOKEN_SECRET=       # min 32 caractere
GUEST_CART_TOKEN_SECRET=           # min 32 caractere

# MAIB
MAIB_PROJECT_ID=
MAIB_PROJECT_SECRET=
MAIB_SIGNATURE_KEY=
MAIB_CALLBACK_IP_POLICY=enforce
MAIB_PAY_URL_ALLOWED_HOSTS=maib.ecommerce.md

# Endpoint-uri operaționale
MAIB_RECONCILE_SECRET=             # min 32 caractere
MAIB_OPERATIONS_SECRET=            # min 32 caractere, separat de reconcile

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_UPLOAD_PRESET=

# Email
RESEND_API_KEY=

# Date companie
SITE_NAME=Cinstit
COMPANY_LEGAL_NAME=
COMPANY_IDNO=
COMPANY_LEGAL_ADDRESS=
COMPANY_EMAIL=
```

---

## Deployment

### Vercel (recomandat)

```bash
pnpm build           # verifică local că build-ul trece
vercel --prod
```

Setează toate variabilele de mediu obligatorii în dashboard-ul Vercel.

### Migrare Cloudinary

Pentru mutarea completă a asset-urilor dintr-un cont Cloudinary în altul și rescrierea URL-urilor din baza de date:

```bash
CLOUDINARY_SOURCE_CLOUD_NAME=vechiul-cloud \
CLOUDINARY_TARGET_CLOUD_NAME=noul-cloud \
CLOUDINARY_TARGET_API_KEY=... \
CLOUDINARY_TARGET_API_SECRET=... \
pnpm cloudinary:migrate
```

Comanda rulează implicit în `dry-run` și scrie un raport JSON în `.tmp/cloudinary-migration/`.

După ce verifici raportul, execută migrarea efectivă:

```bash
CLOUDINARY_SOURCE_CLOUD_NAME=vechiul-cloud \
CLOUDINARY_TARGET_CLOUD_NAME=noul-cloud \
CLOUDINARY_TARGET_API_KEY=... \
CLOUDINARY_TARGET_API_SECRET=... \
pnpm cloudinary:migrate --execute
```

După migrare, actualizează și env-urile aplicației pentru contul nou:

```bash
CLOUDINARY_CLOUD_NAME=noul-cloud
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLOUDINARY_UPLOAD_PRESET=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=noul-cloud
```

### Docker

```bash
docker build -t e-cinstit .
docker run -p 3000:3000 --env-file .env e-cinstit
```

Imaginea folosește `output: standalone` — nu necesită `node_modules` la runtime.

### Migrări DB la primul deploy

```bash
pnpm db:migrate
```

---

## Endpoint-uri cheie

```
GET  /api/health                       — health check (DB ping)
POST /api/payments/maib/callback       — callback server-to-server MAIB
GET  /api/payments/maib/reconcile      — reconciliere manuală plăți pending
GET  /api/payments/maib/ops-check      — status operațional + alerting
POST /api/admin/upload-image           — upload imagini (admin)
GET  /api/search/suggestions           — sugestii căutare produse
```

---

## Scripturi utile

```bash
pnpm security:static        # baseline static: typecheck, deps, secret scan, repo controls
pnpm test:auth             # suita auth/OAuth/middleware
pnpm test:security          # type-check + teste securitate
pnpm security:e2e          # validare dinamică Playwright
pnpm audit:secrets         # verifică fișiere sensibile în git și istoric
pnpm audit:inventory       # afișează inventory-ul de suprafețe și env vars
pnpm audit:deps             # audit dependențe npm
pnpm remediate:checkout     # remediază checkout-uri blocate
pnpm user:promote-admin     # promovează un utilizator la admin
```

Documentația și workbook-ul pentru audit sunt în `docs/security/`.

---

## Observability

- Dashboard operațional plăți: `/dashboard/plati`
- Runbook operațional MAIB: `docs/maib-operations-runbook.md`
- CI security checks: `.github/workflows/security-checks.yml`
