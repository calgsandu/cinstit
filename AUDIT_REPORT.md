# Audit Production Readiness - Cinstit

Data auditului: 2026-03-22

## 1. Executive Summary

- Production Ready: NU
- Score: 56/100
- Blockers critici: 3
- Probleme importante: 8
- Recomandari: 5

Validari executate:

- `pnpm build` -> PASS
- `pnpm audit --prod --audit-level high` -> PASS
- `pnpm lint` -> FAIL
- `pnpm test:security` -> FAIL
- `pnpm test:payments` -> FAIL
- `pnpm test:auth` -> FAIL

Verdict: baza aplicatiei este buna si zona MAIB este peste medie ca rigoare, dar proiectul nu este gata de productie in starea curenta din cauza expunerii de date sensibile in loguri, stergerii incomplete a datelor personale si a faptului ca quality gates-urile principale sunt rosii.

## 2. Tabel Blockers Critici

| # | Sectiune | Fisier | Problema | Severitate |
|---|----------|--------|----------|------------|
| 1 | Securitate / Logging | `src/app/auth/google/start/route.ts:88-109`, `src/app/auth/callback/route.ts:69-149` | Fluxul OAuth logheaza cookie-uri / material de sesiune in clar sau partial mascat. | CRITIC |
| 2 | GDPR / Account | `src/features/account/server/account.ts:504-549`, `src/features/commerce/server/checkout.ts:684-749`, `src/features/account/actions/account.ts:140-153` | "Delete account" anonimizeaza partial si lasa snapshot-uri de adresa + sesiunea activa. | CRITIC |
| 3 | Testing / CI | `tsconfig.json:31-38`, `tests/payments/no-dangerous-html.test.ts:8-42`, `tsconfig.auth-tests.json:21-29`, `tests/auth/auth-routes.test.ts:25-112`, `tests/auth/finalize-and-middleware.test.ts:104-128`, `.github/workflows/security-checks.yml:34-38` | Lintul si suite-urile principale sunt nefunctionale sau stale, iar CI nu impune o poarta verde reala. | CRITIC |

## 3. Tabel Probleme Importante

| # | Sectiune | Fisier | Problema | Severitate |
|---|----------|--------|----------|------------|
| 1 | Auth | `src/app/api/auth/[...path]/route.ts:17-94` | Proxy-ul Neon Auth nu aplica rate limiting local pentru login/register/reset. | IMPORTANT |
| 2 | Admin | `src/features/admin-campaigns/actions.ts:41-152`, `src/features/admin-categories/actions.ts:51-260`, `src/features/admin-attributes/actions.ts:47-204`, `src/features/admin-payments/actions.ts:29-79` | Actiunile admin folosesc guard/rate-limit, dar nu scriu audit log persistent, desi politica de confidentialitate afirma asta. | IMPORTANT |
| 3 | Legal / Config | `src/lib/site/compliance.ts:6-25` | Datele legale obligatorii cad pe placeholder-e silentioase in loc sa opreasca startup-ul. | IMPORTANT |
| 4 | Search / Localizare | `src/features/catalog/server/search.ts:33-38`, `src/features/catalog/server/search.ts:141-183` | Normalizarea diacriticelor este aplicata doar la scoring, nu si la filtrarea SQL a candidatilor. | IMPORTANT |
| 5 | Cart / Checkout | `src/features/commerce/server/cart.ts:236-315` | Cantitatile din cos nu sunt validate fata de stoc, limite per produs sau existenta variantei. | IMPORTANT |
| 6 | Payments / Scalabilitate | `src/app/api/payments/maib/callback/route.ts:16-76`, `src/lib/security/sliding-window-rate-limit.ts:21-76` | Rate limiting-ul callback-ului MAIB este in-memory si nu scaleaza corect pe multiple instante. | IMPORTANT |
| 7 | API / Exposure | `src/app/api/health/route.ts:7-28` | Endpoint-ul public de health expune starea DB si latenta catre oricine. | IMPORTANT |
| 8 | DB / Migrations | `src/lib/db/migrations/meta/_journal.json:132-143` | Metadata-ul migratiilor nu mai este cronologic pentru `0019_partial_refund_status`. | IMPORTANT |

## 4. Tabel Recomandari

| # | Sectiune | Fisier | Problema | Severitate |
|---|----------|--------|----------|------------|
| 1 | DB / Ops | `src/lib/db/index.ts:15-17` | Pool-ul DB foloseste doar `connectionString`, fara tuning explicit de timeout / max conexiuni. | RECOMANDARE |
| 2 | Frontend / Performance | `src/features/catalog/components/CategoryCard.tsx:124-133`, `src/features/admin-products/components/AdminBrandsClient.tsx:435-439` | Exista inca `<img>` neoptimizate in loc de `next/image`. | RECOMANDARE |
| 3 | Error Handling | `src/app/global-error.tsx (lipsa)`, `src/app/not-found.tsx (lipsa)` | Zona publica nu are boundary global si pagina 404 dedicata la radacina App Router. | RECOMANDARE |
| 4 | Testing | `package.json:5-21` | Nu exista framework E2E in repo si nici script dedicat pentru flow-uri browser reale. | RECOMANDARE |
| 5 | Observability | `README.md:137-141` | Exista runbook si dashboard intern, dar nu am gasit integrare cu un serviciu extern de error tracking / structured logging. | RECOMANDARE |

## 5. Constatari Detaliate

### CRITIC

CRITIC
Fisier: `src/app/auth/google/start/route.ts` (linia 88-109)
Problema: ruta de start pentru Google OAuth logheaza statusul Neon, numarul de cookie-uri si chiar inceputul fiecarui `Set-Cookie`. In productie, asta poate ajunge in log aggregation si expune material sensibil de sesiune.
Fix: eliminarea completa a logurilor cu cookie-uri si inlocuirea cu logging structurat minim, fara valori de header. Daca ramane nevoie de debugging, logheaza doar un request id.

CRITIC
Fisier: `src/app/auth/callback/route.ts` (linia 69-149)
Problema: callback-ul OAuth logheaza `neonCookies`, `userId` si alte detalii de sesiune. Chiar daca unele sunt trunchiate, riscul de sensitive data exposure ramane real.
Fix: scoate toate `console.log` / `console.error` care contin cookie-uri, tokeni, user ids sau detalii de sesiune. Pastreaza doar loguri sanitizate, cu severitate si request id.

CRITIC
Fisier: `src/features/account/server/account.ts` (linia 510-547)
Problema: stergerea contului elimina doar adresele de tip `user` si anonimizeaza partial userul auth. Snapshot-urile de adresa folosite in comenzi raman in DB si continua sa contina telefon, strada, oras si legatura cu `userId`.
Fix: defineste o politica explicita de retentie. Daca aceste date trebuie pastrate legal, rupe complet legatura cu utilizatorul si documenteaza exceptia in pagina de privacy. Daca nu, anonimizeaza si tabelele / snapshot-urile care contin PII istorica.

CRITIC
Fisier: `src/features/commerce/server/checkout.ts` (linia 684-749)
Problema: checkout-ul persista snapshot-uri de adresa cu `userId`, telefon si adresa completa. Asta intra in conflict direct cu afirmatia din pagina de privacy ca utilizatorul isi poate exercita dreptul la stergere din cont.
Fix: dupa stergere cont, anonimizeaza snapshot-urile legate de user sau muta retentia istorica pe un model legal separat, fara referinta directa la identitatea initiala.

CRITIC
Fisier: `src/features/account/actions/account.ts` (linia 140-153)
Problema: dupa `deleteAccount`, sesiunea curenta ramane activa. Utilizatorul poate continua cu un cookie valid imediat dupa stergere/anonymizare.
Fix: adauga invalidarea sesiunii server-side si stergerea cookie-urilor de auth in aceeasi operatie, apoi redirect catre pagina publica.

CRITIC
Fisier: `tsconfig.json` (linia 31-38)
Problema: `pnpm test:security` pica deoarece TypeScript include `.next/dev/types/**/*.ts`, iar fisierele generate de Next in dev nu sunt stabile pentru pipeline.
Fix: elimina `.next/dev/types/**/*.ts` din `include` si tine in typecheck doar `next-env.d.ts`, sursele proprii si, daca e nevoie, `.next/types/**/*.ts`.

CRITIC
Fisier: `tests/payments/no-dangerous-html.test.ts` (linia 8-42)
Problema: testul de securitate permite `dangerouslySetInnerHTML` doar in `src/app/(site)/layout.tsx`, dar codul actual foloseste JSON-LD sigur si in alte fisiere. Testul pica chiar si din cauza unui comentariu din `src/lib/utils/normalizers.ts`.
Fix: inlocuieste cautarea bruta `includes("dangerouslySetInnerHTML")` cu o regula mai precisa si extinde allowlist-ul doar pentru cazurile unde HTML-ul este serializat prin `safeJsonLd`.

CRITIC
Fisier: `tsconfig.auth-tests.json` (linia 21-29), `tests/auth/auth-routes.test.ts` (linia 25-112), `tests/auth/finalize-and-middleware.test.ts` (linia 104-128)
Problema: suite-ul `pnpm test:auth` este ramas in urma fata de implementarea curenta. Testele nu mai cunosc noile module auxiliare (`neon-auth-dev-cookies`, `user-security`) si inca asteapta vechiul matcher din `middleware.ts`.
Fix: actualizeaza setup-ul de mock-uri si asertiunile pentru arhitectura actuala, apoi ruleaza testele in CI ca parte din poarta obligatorie de PR.

### IMPORTANT

IMPORTANT
Fisier: `src/app/api/auth/[...path]/route.ts` (linia 17-94)
Problema: ruta exporta direct handler-ele Neon Auth prin wrapper de cookie-uri, fara o protectie aplicata local pentru brute-force pe login/register/reset.
Fix: adauga rate limiting per IP / fingerprint pentru rutele sensibile sau aplica un middleware dedicat in fata acestor metode.

IMPORTANT
Fisier: `src/features/admin-campaigns/actions.ts` (linia 41-152)
Problema: actiunile admin folosesc `mutationGuard.log`, dar nu exista persistenta de audit similara cu zonele unde se foloseste `recordAdminAuditLog`.
Fix: inregistreaza cine a facut actiunea, ce obiect a fost modificat si starea inainte/dupa pentru toate mutatiile administrative sensibile.

IMPORTANT
Fisier: `src/features/admin-categories/actions.ts` (linia 51-260)
Problema: aceeasi lipsa de audit persistent pe CRUD-ul de categorii / subcategorii.
Fix: scrie audit log persistent in aceeasi tranzactie sau imediat dupa mutatia reusita.

IMPORTANT
Fisier: `src/features/admin-attributes/actions.ts` (linia 47-204)
Problema: CRUD-ul de atribute si valori nu lasa urma audit persistenta.
Fix: aplica acelasi standard de audit ca in modulele admin mature.

IMPORTANT
Fisier: `src/features/admin-payments/actions.ts` (linia 29-79), `src/app/(site)/politica-de-confidentialitate/page.tsx` (linia 193-199)
Problema: panoul admin de plati executa actiuni operationale fara audit persistent, desi politica de confidentialitate declara explicit "logare audit pentru operatiunile administrative".
Fix: aliniaza implementarea cu afirmatia legala sau ajusteaza textul politicii daca nu vrei audit complet.

IMPORTANT
Fisier: `src/lib/site/compliance.ts` (linia 6-25)
Problema: informatii legale precum denumirea juridica, IDNO si adresa pot ajunge in productie cu placeholder-e false.
Fix: valideaza toate env-urile legale la startup si opreste boot-ul daca lipsesc in productie.

IMPORTANT
Fisier: `src/features/catalog/server/search.ts` (linia 33-38, 141-183)
Problema: cautarea normalizeaza diacriticele doar dupa ce selecteaza candidatii. Interogarile SQL folosesc campurile brute si pot rata termeni fara diacritice pentru produse stocate cu diacritice.
Fix: foloseste un camp normalizat, `unaccent` in Postgres sau coloane denormalizate pentru cautare.

IMPORTANT
Fisier: `src/features/commerce/server/cart.ts` (linia 236-315)
Problema: `addCartItem` si `setCartItemQuantity` accepta aproape orice cantitate pozitiva si nu verifica stocul sau validitatea variantei in momentul mutatiei.
Fix: recalculeaza disponibilitatea la write-time si blocheaza cantitatile peste stoc / peste limita comerciala.

IMPORTANT
Fisier: `src/app/api/payments/maib/callback/route.ts` (linia 16-76), `src/lib/security/sliding-window-rate-limit.ts` (linia 21-76)
Problema: limitatorul pentru callback-ul MAIB foloseste un `Map` in memorie pe instanta. Pe deployment cu mai multe pod-uri / procese, protectia devine inconsistenta.
Fix: muta rate limit-ul intr-un backend partajat: Postgres, Redis sau edge rate limiting managed.

IMPORTANT
Fisier: `src/app/api/health/route.ts` (linia 7-28)
Problema: endpoint-ul public ofera semnal exact despre reachability DB si latenta.
Fix: protejeaza-l cu secret / network allowlist sau raspunde public doar cu un `200 OK` minimal, fara detalii interne.

IMPORTANT
Fisier: `src/lib/db/migrations/meta/_journal.json` (linia 132-143)
Problema: timestamp-ul pentru migrarea `0019_partial_refund_status` este mai vechi decat `0018_security_foundations`, desi `idx` este mai mare.
Fix: corecteaza metadata si mentine o ordine cronologica reala pentru a evita confuzia operationala.

### RECOMANDARE

RECOMANDARE
Fisier: `src/lib/db/index.ts` (linia 15-17)
Problema: pool-ul DB nu seteaza explicit timeout-uri, limitari de conexiuni sau retry policy.
Fix: configureaza `max`, timeout-uri si praguri operationale potrivite mediului de productie.

RECOMANDARE
Fisier: `src/features/catalog/components/CategoryCard.tsx` (linia 124-133), `src/features/admin-products/components/AdminBrandsClient.tsx` (linia 435-439)
Problema: exista imagini randate cu `<img>` in zone unde `next/image` ar aduce optimizare si control mai bun.
Fix: migreaza la `next/image` acolo unde layout-ul si pipeline-ul permit.

RECOMANDARE
Fisier: `src/app/global-error.tsx (lipsa)`, `src/app/not-found.tsx (lipsa)`
Problema: zona publica nu are boundary global si 404 dedicat la nivel de radacina; doar segmentul admin are fisiere de eroare/not-found.
Fix: adauga pagini root pentru `global-error` si `not-found`, cu UX si observability coerente.

RECOMANDARE
Fisier: `package.json` (linia 5-21)
Problema: nu exista framework sau script E2E pentru checkout, auth si fluxurile MAIB in browser real.
Fix: adauga Playwright pentru smoke tests publice, auth si sandbox MAIB.

RECOMANDARE
Fisier: `README.md` (linia 137-141)
Problema: repo-ul documenteaza dashboard si runbook, dar nu am identificat integrare concreta cu un serviciu extern de error tracking / alerting.
Fix: adauga Sentry / Datadog / Axiom sau echivalent, cu structured logging si alerte pentru plati, auth si DB.

## 6. Sectiuni Verificate

| Sectiune | Verdict scurt |
|---|---|
| 1. Arhitectura | Structura modulara este buna, dar boundary-urile de import sunt rupte de lint si exista duplicare intre actiuni admin. |
| 2. DB + Drizzle | Tipurile si tranzactiile critice sunt in general corecte; metadata de migratii si configurarea pool-ului trebuie intarite. |
| 3. Auth / Authorization | Protectia de rute si role-check-urile exista, dar lipseste throttling local pentru auth si exista log leakage. |
| 4. Securitate | Headers si CSP sunt bine setate; upload-ul admin este bine validat; logging-ul OAuth este blocker. |
| 5. MAIB | Initierea, semnatura callback, idempotenta si reconcilierea sunt bine gandite; limiterul callback nu scaleaza multi-instance. |
| 6. Flux cumparare | Recalcularea totalului la checkout este buna; cosul ramane prea permisiv la nivel de cantitati. |
| 7. Admin | Autorizarea este prezenta; audit logging-ul nu este uniform pe toate modulele. |
| 8. Performanta | Configurarea imaginii si output standalone sunt bune; mai exista `<img>` brute si nu am gasit analiza de bundle / E2E. |
| 9. Error handling / Logging | Exista try/catch in multe zone, dar lipsesc logging structurat, monitoring extern si boundary-uri publice globale. |
| 10. SEO | Metadata, canonical, robots, sitemap si JSON-LD exista pe zona publica. |
| 11. Legal / GDPR | Privacy, Terms, cookie banner si export date exista; stergerea datelor nu este implementata complet. |
| 12. DevOps / CI / Deploy | Dockerfile, health endpoint si workflow CI exista, dar pipeline-ul nu este suficient si nu este verde. |
| 13. Teste | Exista unit/integration tests pe auth/payments, dar toate suite-urile importante sunt in prezent compromise. |
| 14. Localizare | UI-ul este in romana, moneda MDL si formatarile `ro-RO` sunt folosite consecvent; problema principala este cautarea fara diacritice. |
| 15. Accesibilitate | Exista dialoguri si etichete bune in mai multe zone, dar auditul a11y real de tastatura/contrast necesita verificare browser. |

## 7. Observatii Pozitive

- `next.config.ts:11-61` si `middleware.ts:92-183` seteaza un set bun de headere de securitate, inclusiv CSP cu nonce.
- `src/app/api/admin/upload-image/route.ts` contine validari serioase pentru tip, dimensiune si surse remote.
- Fluxul MAIB are elemente bune de productie: recalcul server-side, validare semnatura, idempotenta si reconciliere.
- `src/app/robots.ts`, `src/app/sitemap.ts`, legal pages, exportul de date personale si bannerul de cookie-uri exista si sunt functionale.
- `pnpm build` si `pnpm audit --prod --audit-level high` au trecut.

## 8. Plan de Actiune Prioritizat

Sprint 1:

1. Elimina toate logurile sensibile din auth/OAuth.
2. Refa `deleteAccount` astfel incat sa acopere corect PII istorica sau sa documenteze legal exceptiile, plus invalidarea sesiunii.
3. Adu toate quality gates-urile pe verde: `lint`, `test:security`, `test:payments`, `test:auth`.
4. Extinde CI sa ruleze explicit `pnpm lint`, `pnpm build`, `pnpm test:payments`, `pnpm test:auth`.

Sprint 2:

1. Adauga rate limiting local pentru auth endpoints.
2. Uniformizeaza audit logging-ul pe toate actiunile admin.
3. Introdu validare stricta pentru env-urile legale si comerciale la startup.
4. Corecteaza cautarea fara diacritice si validarea cantitatilor in cos.

Sprint 3:

1. Muta rate limiting-ul callback-ului MAIB pe backend partajat.
2. Restrictioneaza endpoint-ul de health.
3. Adauga `src/app/global-error.tsx` si `src/app/not-found.tsx`.
4. Configureaza observability extern si incepe un set minim de teste E2E.

## 9. Checklist Final Pre-Lansare

- [ ] Toate blockerele critice rezolvate
- [ ] Environment variables de productie configurate
- [ ] Database migrata si seed-uita
- [ ] SSL configurat
- [ ] Backup DB configurat
- [ ] Monitoring activ
- [ ] Error alerting activ
- [ ] Payment flow testat end-to-end cu MAIB sandbox
- [ ] Cookie consent functional
- [ ] Legal pages publicate
- [ ] DNS configurat
- [ ] Performance audit (Lighthouse > 90)
- [ ] Security headers verificate
