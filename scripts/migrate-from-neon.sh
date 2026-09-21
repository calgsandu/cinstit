#!/bin/sh
# Muta baza cinstit.md de pe Neon pe Postgres-ul self-hosted de pe Contabo.
#
# Ruleaza de pe Mac, cu tunelul SSH catre server deschis. Face tot lantul
# intr-o singura trecere ca fereastra in care Neon trebuie sa fie pornit sa fie
# cat mai scurta: dump -> validare -> copie locala -> restore -> paritate.
#
#   NEON_URL="postgresql://..." ./scripts/migrate-from-neon.sh
#
# NEON_URL trebuie sa fie endpointul DIRECT, fara `-pooler`: pooler-ul e in mod
# tranzactie si rupe pg_dump.
set -eu

SERVER=cinstit
PG_CONTAINER=wyopdqfvuzw3gxyy5gsaunhk
DB=cinstit
DBUSER=cinstit
STAMP=$(date -u +%Y%m%d-%H%M%S)
DUMP="cinstit-neon-$STAMP.dump"
LOCAL_COPY="$HOME/Backups/cinstit-db/$DUMP"

: "${NEON_URL:?Seteaza NEON_URL (endpointul direct, FARA -pooler)}"

case "$NEON_URL" in
  *-pooler.*) echo "EROARE: NEON_URL e endpointul pooler. pg_dump are nevoie de cel direct." >&2; exit 1 ;;
esac

say() { printf '\n=== %s ===\n' "$1"; }

say "1/6 Dump din Neon"
# Dump-ul se face pe server, direct in containerul Postgres, ca sa nu treaca
# 277 MB prin laptop de doua ori.
ssh "$SERVER" "docker exec -e PGCONN='$NEON_URL' $PG_CONTAINER \
  sh -c 'pg_dump \"\$PGCONN\" -Fc --no-owner --no-acl -f /tmp/$DUMP'"

say "2/6 Validare arhiva"
ssh "$SERVER" "docker exec $PG_CONTAINER pg_restore -l /tmp/$DUMP | head -5"
ssh "$SERVER" "docker exec $PG_CONTAINER sh -c 'ls -la /tmp/$DUMP'"

say "3/6 Copie de siguranta (server + Mac) inainte de orice restore"
ssh "$SERVER" "mkdir -p /root/backups/cinstit && docker cp $PG_CONTAINER:/tmp/$DUMP /root/backups/cinstit/$DUMP && chmod 600 /root/backups/cinstit/$DUMP"
mkdir -p "$HOME/Backups/cinstit-db"
scp -q "$SERVER:/root/backups/cinstit/$DUMP" "$LOCAL_COPY"
echo "copie locala: $LOCAL_COPY ($(wc -c < "$LOCAL_COPY") octeti)"

say "4/6 Curatare baza de test din septembrie"
ssh "$SERVER" "docker exec $PG_CONTAINER psql -U $DBUSER -d postgres -q -c 'drop database if exists cinstit_test'" || true

say "5/6 Restore local"
# Rolul neondb_owner nu exista aici, de aceea --no-owner/--no-acl.
# Erorile pe CREATE/COMMENT ON EXTENSION sunt asteptate (extensiile exista deja).
ssh "$SERVER" "docker exec $PG_CONTAINER pg_restore --no-owner --no-acl -U $DBUSER -d $DB /tmp/$DUMP" \
  || echo "ATENTIE: pg_restore a raportat erori. Verifica-le inainte de cutover."
ssh "$SERVER" "docker exec $PG_CONTAINER rm -f /tmp/$DUMP"

say "6/6 Paritate"
ssh "$SERVER" "docker exec -i $PG_CONTAINER psql -U $DBUSER -d $DB -q" <<'SQL'
select table_schema || '.' || table_name as tabel,
       (xpath('/row/c/text()',
              query_to_xml(format('select count(*) c from %I.%I', table_schema, table_name),
                           false, true, '')))[1]::text::int as randuri
from information_schema.tables
where table_schema in ('public','neon_auth') and table_type = 'BASE TABLE'
order by 1;

select count(*) as triggere from pg_trigger where not tgisinternal;

select indexname from pg_indexes
where indexname in ('variante_produse_browse_idx',
                    'variante_produse_search_text_trgm_idx');
SQL

say "Gata"
echo "Compara numerele de mai sus cu Neon, apoi ruleaza 'pnpm auth:schema' si treci la env-urile din Coolify."
