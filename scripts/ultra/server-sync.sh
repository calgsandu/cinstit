#!/bin/bash
# Sync preturi/stoc/produse noi din Ultra + NexDistribution. Cron: /etc/cron.d/cinstit-sync
# Pe server: /opt/cinstit-sync/run.sh + env (chmod 600: ULTRA_API_*, NEX_API_TOKEN,
# DATABASE_URL spre containerul Postgres pe reteaua coolify). Serverul n-are node,
# deci scripturile merg ca bundle-uri, reconstruite si urcate la fiecare schimbare:
#   for f in scripts/ultra/dump-catalog.ts scripts/ultra/reconcile.ts scripts/import-ultra-products.ts scripts/nex-sync.ts; do
#     npx esbuild "$f" --bundle --platform=node --target=node22 --format=cjs \
#       --external:pg-native --outfile=out/$(basename "$f" .ts).cjs; done
#   scp out/*.cjs root@169.58.192.74:/opt/cinstit-sync/   (+ server-nightly.sh -> nightly.sh)
cd /opt/cinstit-sync || exit 1
exec 9>/tmp/cinstit-sync.lock
flock -n 9 || exit 0
mkdir -p logs .tmp-import
run() { docker run --rm --network coolify -v /opt/cinstit-sync:/app -w /app --env-file /opt/cinstit-sync/env node:22-alpine node "$@"; }
{
  echo "== $(date -Is) start"
  run dump-catalog.cjs .tmp-import/ultra-delta.jsonl --updated-since=auto \
    && run import-ultra-products.cjs --from-file=.tmp-import/ultra-delta.jsonl
  run nex-sync.cjs
  echo "== $(date -Is) gata"
} >> "logs/$(date +%F).log" 2>&1
find logs -name '*.log' -mtime +30 -delete
