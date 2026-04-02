# PROMPT: Full Production-Readiness Audit — Platforma E-Commerce "Cinstit"

## Context

Ești un senior full-stack engineer și security auditor. Ai în față codul complet al platformei e-commerce **Cinstit** — o aplicație construită pe **Next.js 16, React 19, Neon Postgres, Drizzle ORM, Neon Auth, Resend și Cloudinary**, destinată pieței din Republica Moldova. Platforma include zonă publică (catalog, checkout, plăți MAIB), zonă de cont client și panou de administrare complet.

Trebuie să faci un **audit complet, sistematic, fără omisiuni**, pentru a determina dacă aplicația este **production-ready**. Nu presupune nimic — verifică totul în cod. Fiecare constatare trebuie să conțină **fișierul exact, linia și ce trebuie corectat**.

---

## INSTRUCȚIUNI DE LUCRU

1. **Citește întâi întreaga structură a proiectului** — `find . -type f -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.json" -o -name "*.sql" -o -name "*.env*" -o -name "*.config.*" | head -500` și `tree -L 3 --dirsfirst` (sau echivalent).
2. **Parcurge fiecare modul/secțiune de mai jos** în ordinea dată.
3. **Pentru fiecare problemă găsită**, raportează astfel:

```
🔴 CRITIC / 🟡 IMPORTANT / 🟢 RECOMANDARE
📁 Fișier: path/to/file.ts (linia X–Y)
📝 Problemă: Descriere clară
✅ Fix: Ce trebuie făcut concret (cu snippet de cod dacă e cazul)
```

4. La final, generează un **Production Readiness Score (0–100)** și un **checklist rezumat** cu toate blockerele critice.
5. **Nu te opri** dacă un modul arată bine — verifică-l oricum. Problemele ascunse sunt cele mai periculoase.

---

## SECȚIUNEA 1: ARHITECTURĂ ȘI STRUCTURA PROIECTULUI

Analizează:

- Structura de directoare — este coerentă, scalabilă, urmează convențiile Next.js App Router?
- Separarea responsabilităților — sunt componentele UI, logica de business, data access și utilitarele clar separate?
- Există cod duplicat între module? Caută pattern-uri repetate în mai mult de 2 fișiere.
- Barrel exports — sunt folosite corect sau creează probleme de tree-shaking?
- Există fișiere orfane (neimportate nicăieri)?
- Naming conventions — sunt consistente în tot proiectul (camelCase, kebab-case, PascalCase)?
- Există README actualizat cu instrucțiuni de setup, env vars necesare și deployment?

---

## SECȚIUNEA 2: BAZA DE DATE ȘI DRIZZLE ORM

Citește tot ce e în directoarele de schemă, migrații și queries. Apoi verifică:

### Schema
- Toate tabelele au `createdAt` și `updatedAt`?
- Există **indexuri** pe toate coloanele folosite în WHERE, JOIN, ORDER BY? Verifică query-urile reale din cod și compară cu indexurile din schemă.
- Relațiile FK sunt definite corect? Au ON DELETE / ON UPDATE corespunzătoare?
- Există **soft delete** implementat unde e necesar (comenzi, utilizatori, produse)?
- Tipurile de date sunt corecte? (ex: prețurile sunt `numeric`/`decimal`, nu `float`; cantitățile sunt `integer`, nu `text`)
- Sunt folosite enum-uri pentru statusuri (order status, payment status) sau sunt simple string-uri?
- Există constrângeri CHECK unde e nevoie (preț > 0, cantitate >= 0, email format)?
- Există câmpuri care ar trebui să fie NOT NULL dar nu sunt?

### Migrații
- Migrațiile sunt în ordine cronologică și consistente?
- Există migrații care pierd date (DROP COLUMN fără backup)?
- Este definit un seed script pentru date inițiale (categorii, admin user)?

### Queries și Data Access
- Sunt folosite prepared statements / parametrizare peste tot? Caută **orice** concatenare de string-uri în query-uri.
- Există N+1 query problems? Caută bucle care fac query-uri individuale în loc de JOIN sau batch.
- Tranzacțiile sunt folosite unde e necesar? (checkout, plată, actualizare stoc — trebuie să fie atomice)
- Conexiunile la DB sunt gestionate corect? (pool size, timeout, retry logic)
- Există query-uri fără LIMIT care ar putea returna zeci de mii de rânduri?
- Queries complexe au timeout configurat?

---

## SECȚIUNEA 3: AUTENTIFICARE ȘI AUTORIZARE

### Autentificare (Neon Auth)
- Sesiunile sunt gestionate corect? (httpOnly cookies, secure flag, SameSite, expirare)
- Token-urile JWT (dacă se folosesc) — cum sunt semnate, unde sunt stocate, au expirare rezonabilă?
- Fluxul Google OAuth — redirect URI-urile sunt validate? State parameter e folosit contra CSRF?
- Rate limiting pe login/register — există? Câte încercări pe minut?
- Password reset — token-ul expiră? E single-use? E suficient de lung?
- Sesiunea e invalidată corect la logout? (nu doar ștergerea cookie-ului client-side)
- Există protecție contra session fixation?

### Autorizare
- **Fiecare rută API** și **fiecare server action** verifică autorizarea? Parcurge TOATE fișierele din `app/api/` și orice server action.
- Middleware-ul de autentificare — acoperă toate rutele admin? Listează rutele neacoperite.
- Există **IDOR vulnerabilities**? (ex: `/api/orders/[id]` — verifică dacă user-ul curent are dreptul să vadă comanda respectivă)
- Role-based access — cum e implementat? E verificat server-side, nu doar client-side?
- Rutele admin sunt protejate și la nivel de middleware, și la nivel de API?

---

## SECȚIUNEA 4: SECURITATE

### Input Validation
- **Fiecare endpoint API și server action** validează input-ul? Cu ce? (Zod, manual, nimic?)
- Listează TOATE endpoint-urile/acțiunile care NU au validare sau au validare incompletă.
- Sunt validate: tipurile, lungimile, formatele, range-urile?
- File uploads (dacă există) — sunt validate extensia, MIME type-ul, dimensiunea?

### XSS
- Există `dangerouslySetInnerHTML` folosit undeva? Dacă da, input-ul e sanitizat?
- User-generated content (recenzii, nume, adrese) — e escaped corect la afișare?
- Headerele de securitate sunt setate? (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Content-Security-Policy`)

### CSRF
- Server actions din Next.js au protecție CSRF built-in, dar API routes-urile custom?
- Formularul de checkout și cel de plată sunt protejate?

### SQL Injection
- Drizzle ORM protejează prin design, dar caută `sql.raw()`, `sql\`...\`` cu interpolări nesanitizate, sau query-uri raw.

### SSRF
- Dacă aplicația fetch-uiește URL-uri bazate pe input utilizator (ex: Cloudinary callbacks, webhook-uri), sunt validate?

### Sensitive Data Exposure
- `.env` / `.env.local` sunt în `.gitignore`?
- Există chei API, secrete sau credentials hardcodate în cod? `grep -r "sk_" --include="*.ts" --include="*.tsx"` etc.
- Logurile (console.log, logger) — expun date sensibile? (parole, tokeni, date de card, PII)
- Response-urile API returnează mai multe date decât necesar? (ex: password hash în user object)
- Error messages — expun detalii interne? (stack traces, query-uri SQL, path-uri de fișiere)

### Rate Limiting
- Există rate limiting pe: login, register, forgot password, checkout, API endpoints publice?
- Cum e implementat? (middleware, external service, in-memory — ultimul nu funcționează cu multiple instanțe)

### Headers de Securitate
- Verifică `next.config.js` sau middleware pentru: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.

---

## SECȚIUNEA 5: SISTEMUL DE PLĂȚI MAIB

Aceasta este **secțiunea cea mai critică**. Verifică fiecare linie de cod legată de plăți.

### Inițierea plății
- Suma trimisă la MAIB e calculată server-side din prețurile din DB, nu din ce trimite clientul?
- Există protecție contra race condition (double submit)?
- Order ID-ul e unic și legat de o singură tranzacție?
- Currency este hardcodat corect (MDL)?

### Callback / Webhook
- URL-ul de callback e protejat — verifică semnătura/HMAC de la MAIB?
- Callback-ul este idempotent? (dacă vine de 2 ori, nu procesează comanda de 2 ori)
- Ce se întâmplă dacă callback-ul vine ÎNAINTE de redirect-ul clientului?
- Ce se întâmplă dacă callback-ul NU vine deloc? Există reconciliere?
- Callback-ul e protejat de replay attacks? (timestamp validation)

### Redirect (client-side return)
- Pagina de return verifică statusul plății SERVER-SIDE, nu se bazează pe parametrii din URL?
- Parametrii din URL-ul de return sunt validați și nu pot fi manipulați?
- Există protecție contra unui utilizator care accesează direct URL-ul de success fără plată?

### Reconciliere și Monitorizare
- Există mecanism de verificare periodică a plăților pending?
- Plățile "stuck" (nici success, nici fail) sunt detectate și alertate?
- Există logging complet al fiecărei tranzacții (inițiere, callback, verificare, finalizare)?
- Refund flow — e implementat? E securizat? Doar admin-ul poate iniția?

### Plata la livrare (Cash on Delivery)
- Există limite/restricții pentru guest users?
- Validarea adresei pentru COD — există verificări suplimentare?
- Comenzile COD au un flux separat de confirmare?

### Edge Cases
- Ce se întâmplă dacă utilizatorul schimbă prețul unui produs în coș în timp ce altcineva finalizează checkout-ul?
- Ce se întâmplă dacă stocul devine 0 între adăugare în coș și finalizare?
- Ce se întâmplă la timeout de la MAIB?
- Ce se întâmplă dacă serverul cade între primirea callback-ului și actualizarea comenzii?

---

## SECȚIUNEA 6: FLUXUL DE CUMPĂRARE (E2E)

Parcurge codul pentru fiecare pas:

### Catalog și Căutare
- Căutarea e protejată contra injection?
- Paginarea funcționează corect? (nu se pot cere 10.000 de rezultate)
- Filtrele sunt validate server-side?
- Produsele inactive/draft apar în catalog?

### Coș (Cart)
- Prețurile din coș sunt recalculate din DB la fiecare vizualizare/checkout, nu stocate doar client-side?
- Cantitățile sunt validate (> 0, <= stoc, <= limită per produs)?
- Ce se întâmplă când un produs din coș e șters din catalog?
- Coșul guest se sincronizează corect la autentificare? (merge strategy — ce se întâmplă dacă are produse și în guest cart și în user cart?)

### Checkout
- Validarea adresei — câmpurile obligatorii sunt verificate server-side?
- Summarizarea comenzii — totalul e recalculat server-side?
- Există protecție contra double-submit?
- Fluxul guest vs. authenticated — sunt testate ambele?

### Wishlist
- E funcțional pentru guest users? Dacă da, cum e persistat?
- Sincronizarea guest→authenticated funcționează corect?

---

## SECȚIUNEA 7: PANOUL DE ADMINISTRARE

- **Fiecare acțiune admin** (CRUD produse, comenzi, useri) are autorizare server-side?
- Upload de imagini — validare tip, dimensiune, sanitizare filename?
- Operațiunile bulk (ștergere multiplă, actualizare status) sunt atomice?
- Dashboard stats — query-urile sunt optimizate sau încarcă totul din DB?
- Există audit log pentru acțiunile admin? (cine a schimbat ce și când)
- Exportul de date — e limitat, paginat, sau poate genera timeout/OOM?
- Campanii hero — conținutul HTML (dacă e cazul) e sanitizat?

---

## SECȚIUNEA 8: PERFORMANȚĂ

### Frontend
- **Core Web Vitals pregătire**: imagini optimizate (next/image, format WebP/AVIF, dimensiuni responsive)?
- Componentele grele sunt lazy-loaded? (`dynamic()` / `React.lazy()`)
- Bundle size — analizează cu `@next/bundle-analyzer`. Există dependențe mari care ar trebui externalizate?
- Există re-render-uri inutile? (componente care nu folosesc `memo`, `useMemo`, `useCallback` unde ar trebui)
- CSS — e optimizat? Existe CSS nefolosit?
- Fonts — sunt preloaded / optimizate cu `next/font`?

### Backend
- Query-urile lente — identifică cele care nu au indexuri sau fac full table scan.
- Caching — ce e cached? Ce ar trebui cached dar nu e? (categorii, branduri, produse populare)
- API response times — există operații blocante sau secvențiale care ar putea fi paralele?
- Static Generation vs SSR vs Client — sunt paginile generate cu strategia corectă?
- ISR (Incremental Static Regeneration) e folosit unde are sens? (pagini de categorie, produse)
- Există memory leaks potențiale? (event listeners neîndepărtate, closures care rețin referințe)

### Scalabilitate
- Aplicația funcționează cu multiple instanțe? (sesiuni, rate limiting, in-memory state)
- Cloudinary — e configurat corect pentru transformări on-the-fly? Există fallback?
- Resend — ce se întâmplă când email-ul fail-uiește? Retry? Dead letter?

---

## SECȚIUNEA 9: ERROR HANDLING ȘI LOGGING

- Există un **error boundary global** în React?
- Server actions și API routes — au try/catch consistent?
- Erorile sunt logate cu suficient context? (request ID, user ID, timestamp, input)
- Există **diferență între erorile pentru user și cele pentru log**? (user-ul vede mesaj generic, log-ul vede detalii)
- 404 și 500 pages — sunt customizate și informative?
- Unhandled promise rejections — sunt prinse?
- Ce logging service e folosit? (console.log nu e suficient pentru producție)
- Există structured logging (JSON format)?
- Există alerting pentru erori critice? (plăți eșuate, DB connection lost, etc.)

---

## SECȚIUNEA 10: SEO ȘI METADATA

- Fiecare pagină publică are `<title>`, `<meta description>`, Open Graph tags?
- Există `robots.txt` corect configurat?
- Există `sitemap.xml` generat dinamic?
- URL-urile sunt SEO-friendly? (slug-uri pentru produse, categorii)
- Canonical URLs sunt setate corect?
- Structured data (JSON-LD) pentru produse, breadcrumbs, organizație?
- Hreflang tags (dacă platforma va fi multilingvă)?
- Paginile 404 returnează HTTP 404, nu 200?
- Imaginile au alt text dinamic?
- Loading states nu afectează indexarea? (content e vizibil la SSR/SSG)

---

## SECȚIUNEA 11: CONFORMITATE LEGALĂ ȘI GDPR

- Există pagină de **Politică de Confidențialitate**? Conținutul acoperă: ce date se colectează, cum se procesează, cât se păstrează, cu cine se partajează?
- Există pagină de **Termeni și Condiții**?
- **Cookie consent banner** — e implementat? Blochează cookies non-esențiale înainte de accept?
- **Dreptul la ștergere** — utilizatorul poate solicita ștergerea datelor? Mecanismul e funcțional?
- **Export date personale** — e implementat și funcțional?
- **Consimțământul pentru newsletter** — e explicit (opt-in, nu opt-out)?
- Datele de plată nu sunt stocate local (PCI DSS compliance prin hosted checkout)?
- Logurile nu conțin PII în clar?
- Există politică de retenție a datelor?
- Sunt respectate cerințele legale din Republica Moldova (Legea privind protecția datelor cu caracter personal)?

---

## SECȚIUNEA 12: DEVOPS, CI/CD ȘI DEPLOYMENT

- Există **Dockerfile** / configurare de deployment?
- CI/CD pipeline — are: linting, type checking, teste, build, deploy?
- Environment variables — sunt documentate? Există validare la startup că toate sunt prezente?
- Există **health check endpoint**?
- Database migrations — se rulează automat la deploy sau manual?
- Rollback strategy — cum se face rollback rapid?
- Monitoring — ce tool-uri sunt configurate? (Vercel Analytics, Sentry, etc.)
- Există **backup strategy** pentru baza de date?
- SSL/TLS e forțat?
- Domain și DNS — sunt configurate corect?

---

## SECȚIUNEA 13: TESTE

- Există teste unitare? Ce coverage au? Ce module CRITICE nu sunt testate?
- Există teste de integrare? (în special pentru checkout și plăți)
- Există teste E2E? (Playwright, Cypress)
- Sunt testate edge case-urile de plată? (callback dublu, timeout, sume negative)
- Type safety — TypeScript strict mode e activat? Există `any` sau `@ts-ignore` în cod?
- Există linting configurat și fără erori? (`eslint`, `prettier`)

---

## SECȚIUNEA 14: INTERNALIZARE ȘI LOCALIZARE

- Limba română — e folosită corect în UI? Există greșeli de traducere sau text hardcodat în engleză?
- Formatul datelor — DD.MM.YYYY (format moldovenesc)?
- Moneda — MDL este afișat corect peste tot?
- Numere de telefon — formatul +373 e suportat și validat?
- Adrese — structura corespunde formatului din Moldova?
- Timezone — Europe/Chisinau e configurat corect?

---

## SECȚIUNEA 15: ACCESIBILITATE (a11y)

- Navigarea cu tastatura funcționează pe toate elementele interactive?
- Imaginile au alt text?
- Contrastul culorilor respectă WCAG AA?
- Formularele au label-uri asociate corect?
- ARIA roles și attributes sunt folosite corect?
- Focus management — e corect la deschiderea/închiderea modale?
- Screen reader — conținutul e structurat logic (headings hierarchy)?

---

## FORMAT DE RAPORT FINAL

După ce ai parcurs toate secțiunile, generează:

### 1. Executive Summary
- Production Ready: DA / NU / CONDIȚIONAT
- Score: X/100
- Blockers critici: N
- Probleme importante: N
- Recomandări: N

### 2. Tabel Blockers Critici (nu se poate lansa fără rezolvarea lor)
| # | Secțiune | Fișier | Problemă | Severitate |
|---|----------|--------|----------|------------|

### 3. Tabel Probleme Importante (trebuie rezolvate în max 2 săptămâni post-lansare)
| # | Secțiune | Fișier | Problemă | Severitate |
|---|----------|--------|----------|------------|

### 4. Tabel Recomandări (nice-to-have, îmbunătățiri pe termen mediu)
| # | Secțiune | Fișier | Problemă | Severitate |
|---|----------|--------|----------|------------|

### 5. Plan de Acțiune Prioritizat
Ordonează fix-urile în ordinea în care ar trebui implementate, grupate pe sprint-uri de 1 săptămână.

### 6. Checklist Final Pre-Lansare
- [ ] Toate blockerele critice rezolvate
- [ ] Environment variables de producție configurate
- [ ] Database migrată și seed-uită
- [ ] SSL configurat
- [ ] Backup DB configurat
- [ ] Monitoring activ
- [ ] Error alerting activ
- [ ] Payment flow testat end-to-end cu MAIB sandbox
- [ ] Cookie consent funcțional
- [ ] Legal pages publicate
- [ ] DNS configurat
- [ ] Performance audit (Lighthouse > 90)
- [ ] Security headers verificate (securityheaders.com)

---

**IMPORTANT: Nu sări peste nicio secțiune. Nu presupune că ceva e corect fără să verifici. Fiecare constatare trebuie să fie ancorată în cod real, cu fișier și linie. Scopul este să avem o imagine 100% clară a ce trebuie făcut pentru a lansa în producție.**