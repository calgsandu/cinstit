#!/bin/bash
# Sync preturi/stoc/produse noi din Ultra + NexDistribution. Cron: /etc/cron.d/cinstit-sync
# Pe server: /opt/cinstit-sync/run.sh + env (chmod 600: ULTRA_API_*, NEX_API_TOKEN,
# DATABASE_URL spre containerul Postgres pe reteaua coolify). Serverul n-are node,
# deci scripturile merg ca bundle-uri, reconstruite si urcate la fiecare schimbare:
#   for f in scripts/ultra/dump-catalog.ts scripts/ultra/reconcile.ts scripts/import-ultra-products.ts scripts/nex-sync.ts; do
#     npx esbuild "$f" --bundle --platform=node --target=node22 --format=cjs \
#       --external:pg-native --outfile=out/$(basename "$f" .ts).cjs; done
#   scp out/*.cjs root@169.58.192.74:/opt/cinstit-sync/   (+ server-nightly.sh -> nightly.sh)
# Produsele NOI din Nex: scripturile Python copiate in /opt/cinstit-sync (import-nex-products.py,
# migrate-nex-images-big.py) ruleaza in imaginea locala cinstit-sync-py:
#   docker build -t cinstit-sync-py - <<< $'FROM python:3.12-alpine\nRUN pip install --no-cache-dir pg8000 certifi pillow'
# env mai are NEX_DB_URLS=<DATABASE_URL>; cheile Cloudinary/Resend vin din app.env (vezi alert.sh).
cd /opt/cinstit-sync || exit 1
exec 9>/tmp/cinstit-sync.lock
flock -n 9 || exit 0
mkdir -p logs .tmp-import
source ./alert.sh
refresh_app_env
run() { docker run --rm --network coolify -v /opt/cinstit-sync:/app -w /app --env-file /opt/cinstit-sync/env --env-file /opt/cinstit-sync/app.env node:22-alpine node "$@"; }
py() { docker run --rm --network coolify -v /opt/cinstit-sync:/app -w /app --env-file /opt/cinstit-sync/env --env-file /opt/cinstit-sync/app.env cinstit-sync-py python "$@"; }
LOG="logs/$(date +%F).log"
fail=""
{
  echo "== $(date -Is) start"
  { run dump-catalog.cjs .tmp-import/ultra-delta.jsonl --updated-since=auto \
    && run import-ultra-products.cjs --from-file=.tmp-import/ultra-delta.jsonl; } || fail="$fail Ultra"
  run nex-sync.cjs || fail="$fail Nex"
  # produse noi Nex (sare ce exista deja), apoi pozele lor pe Cloudinary (originea Nex e lenta)
  py import-nex-products.py > .tmp-import/nex-import.out 2>&1 || fail="$fail Nex-produse-noi"
  grep -E "^(inserted|new categories|new subcategories|  sub:)|rror|Traceback" .tmp-import/nex-import.out
  py migrate-nex-images-big.py | grep -v "  FAIL:"
  echo "== $(date -Is) gata${fail:+ CU ERORI:$fail}"
} >> "$LOG" 2>&1
# .last-ok = ultima rulare fara erori. O rulare picata singura nu alerteaza (noaptea
# reconcilierea consuma cota API Ultra si incrementalul poate lua 429); doua la rand da.
if [ -z "$fail" ]; then touch .last-ok
elif [ -z "$(find .last-ok -mmin -380 2>/dev/null)" ]; then
  alert "Sync preturi/stoc esuat de 2 ori la rand:$fail" "$LOG" >> "$LOG" 2>&1
fi
find logs -name '*.log' -mtime +30 -delete
