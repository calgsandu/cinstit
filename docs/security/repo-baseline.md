# Repo Baseline

Snapshot-ul de mai jos descrie controalele care pot fi confirmate direct din workspace.

## Controale confirmate

| Zonă | Evidență în repo |
| --- | --- |
| HTTP security headers | `next.config.ts` setează `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`, `COOP`; `middleware.ts` aplică `CSP` cu nonce per request. |
| Auth și routing protejat | `middleware.ts`, `src/lib/server/auth-session.ts`, `src/lib/server/admin-auth.ts`, `src/features/storefront/server/auth.ts`. |
| CSRF / same-origin / idempotency / rate-limit | `src/lib/security/admin-mutation.ts`, `src/lib/security/public-mutation.ts`, `src/lib/security/read-rate-limit.ts`. |
| Payment callback hardening | `src/app/api/payments/maib/callback/route.ts`, `src/lib/payments/maib.ts`, `src/lib/payments/maib-operations.ts`. |
| Admin audit și user security state | `src/lib/db/migrations/0018_security_foundations.sql`, `src/lib/server/user-security.ts`, `src/lib/server/admin-auth.ts`. |
| Upload / import imagine | `src/app/api/admin/upload-image/route.ts` conține validare MIME, limită de mărime, SSRF hardening și allowlist de host-uri. |
| CI lanes | `.github/workflows/security-checks.yml` separă `static-security`, `auth-security`, `e2e-security`. |

## Baseline curent

- `pnpm audit --prod --audit-level high` trebuie să rămână fără vulnerabilități `High/Critical`.
- `pnpm test:security` și `pnpm test:auth` sunt lane-uri de gating și nu mai depind de includerea testelor E2E în typecheck-ul static.
- `pnpm audit:secrets` verifică fișiere sensibile urmărite în git și urme de `.env/.pem/certificates` în istoric.
- `pnpm audit:repo` validează prezența controalelor și artefactelor minime necesare pentru audit.

## Limitări

- Repo-ul nu poate confirma singur setările efective din Vercel/hosting, Neon, MAIB, Cloudinary, Resend și GitHub.
- Validarea dinamică rămâne obligatorie pe staging/preview cu headere și integrare reală.
- Orice expunere istorică de secrete trebuie tratată ca incident operațional și urmată de rotație, chiar dacă fișierul nu mai este urmărit acum.
