This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

## MAIB Checkout

Proiectul include acum un flux de checkout MAIB bazat pe `v1/pay`, cu:

- checkout găzduit de MAIB, fără procesare locală a datelor de card
- verificare de semnătură pentru callback-ul server-to-server
- rezervare de stoc la inițierea checkout-ului și eliberare la eșec/timeout
- procesare idempotentă pentru callback-uri duplicate
- reconciliere server-to-server prin `pay-info`

### Variabile de mediu necesare

Setează următoarele variabile înainte de a folosi checkout-ul:

```bash
APP_URL=https://cinstit.md
MAIB_PROJECT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
MAIB_PROJECT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
MAIB_SIGNATURE_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
PAYMENT_RESULT_TOKEN_SECRET=un-secret-lung-pentru-linkurile-de-rezultat
GUEST_CART_TOKEN_SECRET=un-secret-lung-pentru-cookie-urile-guest
NEON_AUTH_COOKIE_SECRET=un-secret-lung-pentru-cookie-urile-neon

# opțional, dacă vrei să securizezi endpoint-ul de reconciliere
MAIB_RECONCILE_SECRET=un-secret-lung

# politică IP pentru callback:
# - enforce: fail-closed, acceptă doar IP-urile allowlist-ate
# - signature_only: validează doar semnătura
MAIB_CALLBACK_IP_POLICY=enforce
MAIB_CALLBACK_IP_ALLOWLIST=91.250.245.70,91.250.245.71,91.250.245.142

# host-urile acceptate pentru payUrl-ul returnat de MAIB
MAIB_PAY_URL_ALLOWED_HOSTS=maib.ecommerce.md

# limitare trafic pe callback
MAIB_CALLBACK_RATE_LIMIT_WINDOW_MS=60000
MAIB_CALLBACK_RATE_LIMIT_MAX=120
MAIB_CALLBACK_GLOBAL_RATE_LIMIT_MAX=500

# retenție pentru payload-urile brute redacted/hash-uite
MAIB_RAW_PAYLOAD_RETENTION_DAYS=30

# monitoring / alerting operațional
MAIB_OPERATIONS_SECRET=un-secret-pentru-ops-check
MAIB_ALERT_WEBHOOK_URL=https://hooks.example.com/maib
MAIB_PENDING_ALERT_MINUTES=20
MAIB_ALERT_STALE_PENDING_COUNT=1
MAIB_ALERT_PENDING_WITHOUT_CALLBACK_COUNT=1
MAIB_ALERT_SUSPECT_PAYMENTS_24H=1
MAIB_ALERT_INVALID_CALLBACKS_24H=3
MAIB_ALERT_CALLBACK_INCIDENTS_24H=5

# date companie afisate public pentru conformare
SITE_NAME=Cinstit
MERCHANT_NAME=Cinstit
COMPANY_LEGAL_NAME=Cinstit SRL
COMPANY_IDNO=1000000000000
COMPANY_LEGAL_ADDRESS=Str. Exemplu 10, Chisinau, Republica Moldova
COMPANY_SUPPORT_ADDRESS=Str. Exemplu 10, Chisinau, Republica Moldova
COMPANY_PHONE=+37360123456
COMPANY_EMAIL=contact@cinstit.md
COMPANY_SUPPORT_HOURS=Luni - Vineri, 09:00 - 18:00

# email transactional pentru confirmarea platii
RESEND_API_KEY=re_xxxxxxxxxxxxx
PAYMENT_CONFIRMATION_FROM_EMAIL=plati@cinstit.md
PAYMENT_CONFIRMATION_REPLY_TO=support@cinstit.md

# upload-uri și imagini aprobate
CLOUDINARY_CLOUD_NAME=cloud-ul-tau
```

Imaginile externe randate prin `next/image` sunt acceptate doar de pe origin-ul definit prin
`APP_URL` și din Cloudinary-ul configurat prin `CLOUDINARY_CLOUD_NAME`.

### Endpoint-uri locale

```text
Checkout UI:              /checkout
Rezultat checkout:        /checkout/rezultat
Termeni si conditii:      /termeni-si-conditii
Politica confidentiala:   /politica-de-confidentialitate
Livrare si retur:         /livrare-si-retur
Contact:                  /contact
Callback MAIB:            /api/payments/maib/callback
Reconciliere manuală:     /api/payments/maib/reconcile
Ops check / alerting:     /api/payments/maib/ops-check
```

### Observație importantă

Pagina `okUrl` sau `failUrl` este doar experiență de utilizator. Comanda este confirmată ca
plătită doar după callback-ul MAIB validat și, la nevoie, după verificarea `pay-info`.

Pagina de rezultat poate fi deschisă doar de sesiunea care deține checkout-ul sau prin
token-ul opac inclus în redirect-ul MAIB.

### Observability și runbook

- Dashboard operațional plăți: `/dashboard/plati`
- Runbook operațional: `docs/maib-operations-runbook.md`

### Security checks

Rulează verificările locale relevante înainte de deploy:

```bash
pnpm test:security
pnpm audit:deps
```

CI-ul din `.github/workflows/security-checks.yml` rulează aceleași controale pe push, PR și
săptămânal.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
