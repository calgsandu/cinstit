# Cutover Neon → PostgreSQL self-hosted

Procedura de rulat **pe 1 octombrie 2026, dimineata**, cand cota Neon se
reseteaza. Codul e deja scris si verificat pe branch-ul
`migrare/postgres-selfhosted`; ce ramane e mutarea datelor si comutarea
aplicatiei.

## De ce dimineata devreme

Proiectul Neon `silent-art-90112622` a consumat 110 CU-ore dintr-o cota lunara
de 100 si e suspendat din 19 septembrie — site-ul returneaza 500 pe rutele care
ating baza. Cota se reseteaza la `2026-10-01T00:00:00Z`
(`consumption_period_end` din API-ul Neon), dar consumul e de ~6 CU-ore pe zi,
deci fereastra se inchide din nou pe la mijlocul lunii. Dump-ul se ia in
primele ore ale zilei de 1 octombrie, nu mai tarziu.

## Precondiții

| Ce | Unde | Stare |
|---|---|---|
| PostgreSQL 17 pornit, retea interna, fara port public | Coolify, uuid `wyopdqfvuzw3gxyy5gsaunhk` | gata |
| Extensii `btree_gist`, `pg_trgm`, `pg_stat_statements`, `plpgsql` | baza `cinstit` | gata |
| Backup la 3h + rotatie 30 | `/usr/local/bin/cinstit-db-backup.sh`, cron root | gata |
| Copie off-site pe Mac la 6h | `~/.local/bin/cinstit-db-pull`, launchd `md.cinstit.dbpull` | gata |
| `BETTER_AUTH_SECRET` in Coolify | env `hwd1motclvjbamjzfan8t4pu` | gata |
| Redirect URI-uri in Google Cloud Console | client `757193055903-44g8qs2q…` | gata |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in Coolify | env `msfvtbnt…` / `lagrhbhg…` | gata |

### Google OAuth — facut pe 21 septembrie

Pe clientul OAuth `Cinstit` din proiectul `cinstit` sunt acum trei redirect URI:

1. `https://ep-billowing-king-…neonauth…` — cel vechi, pastrat pentru rollback
2. `https://cinstit.md/api/auth/callback/google` — Better Auth in productie
3. `http://localhost:3000/api/auth/callback/google` — Better Auth in dev

**Google nu mai lasa sa citesti un client secret existent** („Viewing and
downloading client secrets is no longer available"), iar cel vechi nu era
salvat nicaieri local — traia doar in configul Neon Auth. De aceea clientul are
acum doua secrete active: cel vechi (`****jwx`, folosit in continuare de Neon)
si unul nou (`****QroU`, folosit de Better Auth). Google permite explicit asta
pentru rotatie fara downtime.

Copia noastra a secretului nou e in `~/.config/cinstit-google-secret` (chmod
600). E singurul loc din afara Coolify unde mai exista — muta-l intr-un manager
de parole.

---

## Pasii

Comenzile presupun tunelul SSH deschis (`ssh cinstit` are `LocalForward 8000`),
token-ul Coolify in `~/.config/coolify-token` si variabila:

```bash
export CT=$(cat ~/.config/coolify-token)
```

### 1–3. Dump, restore si paritate

Neon raspunde doar cat tine cota, deci pasii astia nu se scriu de mana. Toata
secventa e in [`scripts/migrate-from-neon.sh`](../scripts/migrate-from-neon.sh):
dump in containerul Postgres, validare cu `pg_restore -l`, copie pe server
**si** pe Mac inainte de orice restore, restore, apoi numarul de randuri pentru
fiecare tabel din `public` si `neon_auth`.

```bash
NEON_URL="postgresql://neondb_owner:PAROLA@ep-billowing-king-ag2z1nn8.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require" \
  ./scripts/migrate-from-neon.sh
```

Endpointul **direct**, fara `-pooler` — pooler-ul e in mod tranzactie si rupe
`pg_dump`. Scriptul refuza singur un string cu `-pooler`, ca sa nu ajungi cu un
dump corupt. Parola e in `DATABASE_URL` din Coolify (`goeooc751s8dwep3hhaiiqsy`).

`pg_restore` poate raporta erori pe `CREATE EXTENSION` si `COMMENT ON EXTENSION`
(exista deja) — sunt asteptate. Orice altceva se investigheaza inainte de a
merge mai departe.

Compara numerele de randuri cu Neon cat timp mai e pornit. Obligatoriu sa
coincida: `produse`, `variante_produse`, `comenzi`, `plati`, `neon_auth.user`
(22 de randuri), `neon_auth.account` (22). Scriptul verifica si cele 13 triggere
si indexurile `variante_produse_browse_idx` /
`variante_produse_search_text_trgm_idx`.

### 4. Schema de auth

Baza restaurata vine cu tabelele create de serviciul gazduit Neon Auth, care
ruleaza alta versiune de Better Auth. Verifica daca lipseste ceva:

```bash
DATABASE_URL="postgresql://cinstit:PAROLA@127.0.0.1:5433/cinstit" pnpm auth:schema
```

(tunel: `ssh -f -N -L 127.0.0.1:5433:$(ssh cinstit 'docker inspect wyopdqfvuzw3gxyy5gsaunhk --format "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}"'):5432 cinstit`;
parola: `ssh cinstit 'docker exec wyopdqfvuzw3gxyy5gsaunhk printenv POSTGRES_PASSWORD'`)

Daca raporteaza coloane lipsa, `pnpm auth:schema -- --sql` arata SQL-ul exact
si `-- --apply` il aplica. Schema canonica pe care o asteapta codul e in
[`docs/schema-better-auth.sql`](schema-better-auth.sql).

### 5. Variabile in Coolify

**Individual per cheie, niciodata bulk** — endpointul bulk creeaza duplicate.

Si un `POST /envs` simplu are doua efecte secundare, verificate pe 21
septembrie: creeaza o copie `is_preview: true` a variabilei, si o marcheaza
`is_buildtime: true`. A doua e problema reala — un secret build-time ajunge in
straturile imaginii Docker. Dupa fiecare `POST` de secret: sterge copia de
preview (`DELETE /envs/{uuid}`) si trimite un `PATCH` cu
`{"is_buildtime": false, "is_runtime": true}`. Campul se numeste `is_buildtime`,
nu `is_build_time`. Verifica la final ca nu exista chei duplicate.

```bash
APP=alsh2f1hvnzvjzwx35ohnemh
PGPASS=$(ssh cinstit 'docker exec wyopdqfvuzw3gxyy5gsaunhk printenv POSTGRES_PASSWORD')

# DATABASE_URL: retea interna docker, deci fara sslmode/channel_binding
curl -sS -X PATCH -H "Authorization: Bearer $CT" -H "Content-Type: application/json" \
  -d "{\"key\":\"DATABASE_URL\",\"value\":\"postgres://cinstit:$PGPASS@wyopdqfvuzw3gxyy5gsaunhk:5432/cinstit\"}" \
  "http://localhost:8000/api/v1/applications/$APP/envs"

# GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET si BETTER_AUTH_SECRET sunt deja
# setate (21 septembrie). Singura cheie de schimbat la cutover e DATABASE_URL.
```

Variabilele Neon raman pe loc pana dupa fereastra de observatie — sunt ignorate
de cod, dar sunt utile la rollback. Se sterg la pasul final.

### 6. Deploy

```bash
git checkout main && git merge --no-ff migrare/postgres-selfhosted && git push
~/.local/bin/cinstit-deploy
~/.local/bin/cinstit-deploy logs
```

---

## Verificare

### Functional

- [ ] home, o pagina de categorie, un PDP
- [ ] cautare cu diacritice (`șurub`, `făină`)
- [ ] cos → checkout
- [ ] login cu Google
- [ ] login cu parola pe unul din cele 6 conturi cu parola
- [ ] resetare parola (emailul vine acum de la noi prin Resend, nu de la Neon)
- [ ] `/dashboard` cu contul de admin
- [ ] joc + leaderboard

### Sub sarcina

```bash
curl -sS https://cinstit.md/sitemap.xml | grep -o '<loc>[^<]*' | cut -c6- | shuf -n 300 > /tmp/urls.txt
xargs -P 30 -I{} curl -sS -o /dev/null -w "%{http_code} %{time_total}\n" \
  -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" {} < /tmp/urls.txt \
  | sort | uniq -c | sort -rn
```

Referinta masurata pe Neon in septembrie: 300× HTTP 200, medie 2,96 s.
Conditie de acceptare: **zero 5xx**. Latenta per query scade de la ~25 ms la
~0,2 ms, deci media ar trebui sa fie vizibil mai mica.

### Loguri

`~/.local/bin/cinstit-deploy logs` — zero `Connection terminated`, zero
`WebSocket`, zero `exceeded the quota`.

### Restore drill

Fara pasul asta, backup-urile sunt o presupunere:

```bash
ssh cinstit '
  set -e
  LATEST=$(ls -1t /root/backups/cinstit/*.dump | head -1)
  docker run -d --name restore-drill -e POSTGRES_PASSWORD=drill postgres:17-alpine
  sleep 8
  docker cp "$LATEST" restore-drill:/tmp/d.dump
  docker exec restore-drill psql -U postgres -c "create database drill"
  docker exec restore-drill pg_restore --no-owner --no-acl -U postgres -d drill /tmp/d.dump
  docker exec restore-drill psql -U postgres -d drill -c "select count(*) from produse"
  docker rm -f restore-drill
'
```

### Search Console

Dupa ce trece **17 octombrie** fara incident (data la care se termina cota pe
Neon in lunile trecute), in GSC → „Eroare de server (5xx)" → **Validează
remedierea**. Validarea curenta, pornita pe 22.08, e depasita de evenimente.
Rezultatele apar in 1–2 saptamani.

---

## Rollback

Pana la pasul 6 nimic nu e ireversibil: aplicatia inca citeste din Neon.

Dupa deploy, rollback inseamna readucerea vechiului `DATABASE_URL` (endpointul
cu `-pooler`) si a `NEON_AUTH_BASE_URL`, apoi redeploy — dar numai daca Neon
mai are cota. Scrierile facute intre timp pe Postgres-ul local se recupereaza
din dump-urile de la 3h. De aceea fereastra de cutover se tine scurta.

## Ce se schimba pentru utilizatori

- **Toti cei 22 se deconecteaza o data.** Numele cookie-ului se schimba din
  `__Secure-neon-auth.session_token` in `__Secure-better-auth.session_token`,
  deci sesiunile vechi nu mai sunt recunoscute. Acceptat.
- **Parolele ar trebui sa mearga mai departe.** Neon Auth e Better Auth
  (API-ul Neon raporteaza `auth_provider: "better_auth"`), deci hash-ul scrypt
  are acelasi format. Daca totusi unul din cele 6 conturi cu parola nu poate
  intra, fluxul de resetare exista si acum trimite emailul prin Resend.

## Dupa ~2 saptamani stabile

1. Sterge variabilele Neon din Coolify: `NEON_AUTH_BASE_URL`
   (`weufn4ghxafa6qojkaihuiia`), `NEON_AUTH_URL` (`wzzwnqbigzhojctpaqirfv1b`),
   `NEXT_PUBLIC_NEON_AUTH_URL` (`qcse68qp9uueyyl5e970dcca`),
   `NEON_AUTH_COOKIE_SECRET` (`cjdvu8s5sygcb1ssy8soy4jl`).
   **Nu** sterge `AUTH_SESSION_SECRET` — semneaza token-urile de cos invitat si
   linkurile de dezabonare de la newsletter.
2. Scoate redirect URI-ul vechi din Google Cloud Console si **dezactiveaza apoi
   sterge secretul vechi** (`****jwx`) — Google avertizeaza singur ca doua
   secrete active cresc riscul.
3. Abia apoi sterge proiectul Neon.

## Ce ramane in afara migrarii

Trecerea de la nonce CSP la hash-uri si mutarea partilor dependente de user din
Navbar pe client, ca PDP-urile sa devina statice/ISR. Dupa migrare nu mai e
urgent — nu mai exista cota de compute care sa se epuizeze — dar ramane cea mai
buna parghie pentru cele 14.992 de pagini „Descoperită – nu este indexată",
fiindca bugetul de crawl depinde de viteza de raspuns.
