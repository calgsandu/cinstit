# Migrarea de pe Neon pe PostgreSQL self-hosted

**Facuta pe 21 septembrie 2026.** Aplicatia citeste acum din Postgres 17 de pe
Contabo. Neon ramane pornit ca plasa de rollback pana in jurul lui 5 octombrie.

## De ce

Proiectul Neon era pe planul gratuit: 100 CU-ore pe luna, per proiect. Cele
37.372 de pagini de produs sunt complet dinamice, iar Googlebot singur ardea
~6 CU-ore pe zi, deci cota se termina pe la mijlocul fiecarei luni. Pe 19
septembrie compute-ul s-a suspendat si site-ul a inceput sa raspunda 500 pe
orice ruta care atinge baza — exact cele 4.977 de „Eroare de server (5xx)" din
Search Console.

Mutarea pe serverul pe care aplicatia rula deja costa $0 in plus si scoate cu
totul notiunea de cota de compute.

## Ce ruleaza acum

| | |
|---|---|
| Baza | PostgreSQL 17.11 in Coolify, uuid `wyopdqfvuzw3gxyy5gsaunhk` |
| Retea | doar reteaua interna `coolify`, fara port publicat; `ufw` = 22/80/443 |
| Tuning | `shared_buffers` 1 GB, `effective_cache_size` 3 GB, `pg_stat_statements` |
| Auth | Better Auth in proces, peste aceleasi tabele din schema `neon_auth` |
| Backup | dump la 3h pe server (rotatie 30) + pull pe Mac la 6h (rotatie 40) |

## Verificarea de la cutover

Comparatie directa cu Neon, cat timp era inca pornit:

- **44 de tabele**, `public` + `neon_auth` — numar de randuri identic peste tot
- **397 de obiecte** de baza (triggere, indexuri, functii, extensii) — identice.
  Nota: sunt **9 triggere**, nu 13 cum spunea planul initial; Neon insusi are 9.
- `neon_auth` nu a avut nevoie de nicio modificare pentru Better Auth
- toate cele 6 parole erau deja in formatul scrypt Better Auth
  (salt 16 octeti `:` cheie 64 octeti); celelalte 16 conturi sunt Google
- **300 de URL-uri la concurenta 30 cu User-Agent Googlebot: 300x HTTP 200**,
  zero 5xx

### Despre viteza

Planul prezicea raspunsuri vizibil mai rapide, fiindca latenta per query scade
de la ~25 ms la ~0,2 ms. **Nu s-a intamplat.** Masurat: ~2,85 s medie la cald,
3,8-4,0 s pe URL-uri reci, fata de 2,96 s referinta pe Neon.

Motivul: timpul de raspuns e dominat de randarea SSR, nu de latenta spre baza,
iar acum aplicatia si Postgres impart aceleasi 4 vCPU (pe Neon, baza avea
compute separat si elastic). In testul de sarcina `load average` urca la 3,17
din 4 — suntem limitati de CPU, nu de baza.

Castigul real al migrarii e disparitia erorilor 5xx si a cotei, nu viteza.
Pentru viteza, pasul care conteaza e cel din sectiunea finala.

## Capcane intalnite, ca sa nu se repete

**Cheile din `neon_auth` sunt `uuid`.** Tabelele create de Neon au
`id uuid default gen_random_uuid()` si `userId uuid`. Generatorul implicit de
id-uri din Better Auth produce siruri base62 de 32 de caractere, iar Postgres
le respinge cu `invalid input syntax for type uuid` — adica nimeni nu se putea
autentifica, nici cu parola, nici cu Google. Fixul e
`advanced.database.generateId: "uuid"` in [src/lib/server/auth.ts](../src/lib/server/auth.ts).

`pnpm auth:schema` nu a prins asta initial, fiindca `getMigrations` raporteaza
doar tabele si coloane **absente**, niciodata tipurile lor. Scriptul verifica
acum si tipurile cheilor.

**`POST /envs` in Coolify are doua efecte secundare:** creeaza o copie
`is_preview: true` a variabilei si o marcheaza `is_buildtime: true`. A doua e
problema reala — un secret build-time ajunge in straturile imaginii Docker.
Dupa fiecare `POST` de secret: `DELETE /envs/{uuid}` pe copia de preview si un
`PATCH` cu `{"is_buildtime": false, "is_runtime": true}`. Campul se numeste
`is_buildtime`, nu `is_build_time`.

**Google nu mai lasa sa citesti un client secret existent.** Cel vechi traia
doar in configul Neon Auth si nu era salvat nicaieri local. Clientul OAuth are
acum doua secrete active: cel vechi (`****jwx`, inca folosit de Neon pentru
rollback) si unul nou (`****QroU`, folosit de Better Auth). Copia noastra:
`~/.config/cinstit-google-secret`, chmod 600 — **singurul loc din afara Coolify
unde mai exista**.

**Cota gratuita Neon e per proiect, nu per organizatie** (verificat: un proiect
nou in organizatia „blocata" pornea normal). Upgrade-ul reseteaza perioada de
consum: `consumption_period_start` a sarit de la 1 septembrie la momentul
upgrade-ului, deci orele consumate pe planul gratuit nu se factureaza retroactiv.

## Rollback

Repune in Coolify vechiul `DATABASE_URL` (endpointul **cu** `-pooler`) si
redeploy. Variabilele `NEON_AUTH_*` sunt inca acolo, iar secretul vechi de
Google e inca activ, deci fluxul vechi functioneaza intreg.

Scrierile facute intre timp pe Postgres-ul local se recupereaza din dump-urile
de la 3h din `/root/backups/cinstit/`.

Proiectul Neon are o cota de siguranta setata
(`settings.quota.compute_time_seconds = 432491`). La ritmul de dinainte, un
rollback ar tine ~1,5 zile inainte ca Neon sa se auto-suspende. Daca ajungi
acolo, ridica intai cota.

## Ce a mai ramas de facut

### Acum

- [x] **Login testat pe 21 septembrie, 18:40** — merge. Doua sesiuni create
      prin Google de pe iPhone, cu id-uri uuid valide; hook-ul
      `finalizeAuthenticatedSession` a rulat (scope-ul `merge` apare in loguri,
      fara eroare) si emailul de bun venit a plecat. Cele doua `status: 'error'`
      din loguri sunt limitatorul de rata pe `account-welcome-route`, fiindcă
      logarea s-a facut de doua ori la cateva secunde — comportament corect.
      **Login-ul cu parola** (6 conturi) ramane netestat; formatul hash-ului e
      compatibil, iar resetarea prin Resend e plasa daca vreunul nu intra.
- [ ] Muta `~/.config/cinstit-google-secret` in managerul de parole.

### Dupa ~2 saptamani stabile

1. Sterge variabilele Neon din Coolify: `NEON_AUTH_BASE_URL`
   (`weufn4ghxafa6qojkaihuiia`), `NEON_AUTH_URL` (`wzzwnqbigzhojctpaqirfv1b`),
   `NEXT_PUBLIC_NEON_AUTH_URL` (`qcse68qp9uueyyl5e970dcca`),
   `NEON_AUTH_COOKIE_SECRET` (`cjdvu8s5sygcb1ssy8soy4jl`).
   **Nu** sterge `AUTH_SESSION_SECRET` — semneaza token-urile de cos invitat si
   linkurile de dezabonare de la newsletter.
2. Scoate redirect URI-ul vechi din Google Cloud Console si dezactiveaza apoi
   sterge secretul vechi (`****jwx`).
3. Sterge proiectul Neon si treci organizatia inapoi pe planul gratuit. Pana
   atunci costa ~$0,11 pe luna (doar storage — compute-ul e la zero de cand a
   plecat traficul).
4. Fa un restore drill, ca backup-urile sa nu fie o presupunere:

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

Dupa cateva zile fara 5xx, in GSC -> „Eroare de server (5xx)" -> **Validează
remedierea**. Validarea pornita pe 22.08 e depasita de evenimente.

### Pasul care aduce viteza

Trecerea de la nonce CSP la hash-uri, plus mutarea partilor dependente de user
din `Navbar` pe client, ca paginile de produs sa devina statice/ISR. Acum toate
rutele ies `f` la build, deci fiecare accesare a Googlebot inseamna SSR
complet — de aici vin cele 3-4 secunde, si tot de aici vin cele 14.992 de
pagini „Descoperită – nu este indexată". Nu mai e urgent, fiindca nu mai exista
cota care sa se epuizeze, dar e singura parghie reala pe viteza.
