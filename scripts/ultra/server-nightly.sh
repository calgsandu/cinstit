#!/bin/bash
# Reconciliere zilnica cu catalogul COMPLET Ultra. Pe server: /opt/cinstit-sync/nightly.sh,
# cron in /etc/cron.d/cinstit-sync la 00:40, imediat dupa sync-ul de 00:30 (impart cota API Ultra). Bundle reconcile.cjs ca in server-sync.sh.
# Dump-ul complet (~200 pagini) da 429 dupa ~100 pagini si cota revine in ~2h:
# il reluam de unde a ramas, de cel mult 4 ori. Lock separat de sync-ul din 3 in 3 ore.
cd /opt/cinstit-sync || exit 1
exec 8>/tmp/cinstit-nightly.lock
flock -n 8 || exit 0
mkdir -p logs .tmp-import
source ./alert.sh
refresh_app_env
run() { docker run --rm --network coolify -v /opt/cinstit-sync:/app -w /app --env-file /opt/cinstit-sync/env --env-file /opt/cinstit-sync/app.env node:22-alpine node "$@"; }
F=.tmp-import/ultra-full-nightly.jsonl
LOG="logs/$(date +%F)-nightly.log"
fail=""
{
  echo "== $(date -Is) nightly start"
  ok=0
  for attempt in 1 2 3 4; do
    if [ "$attempt" = 1 ]; then off=0; else off=$(wc -l < "$F"); fi
    if run dump-catalog.cjs "$F" --start-offset="$off"; then ok=1; break; fi
    echo "dump oprit la $(wc -l < "$F") produse, reiau peste 2h"
    sleep 7200
  done
  if [ "$ok" = 1 ]; then
    { run reconcile.cjs "$F" .tmp-import/ultra-fix.jsonl --also=.tmp-import/ultra-delta.jsonl \
      && run import-ultra-products.cjs --from-file=.tmp-import/ultra-fix.jsonl; } || fail="reconciliere"
  else
    fail="dump complet Ultra (API refuza)"
    echo "dump complet ESUAT, reconcilierea sarita"
  fi
  echo "== $(date -Is) nightly gata${fail:+ CU ERORI: $fail}"
} >> "$LOG" 2>&1
[ -n "$fail" ] && alert "Reconcilierea nocturna Ultra esuata: $fail" "$LOG" >> "$LOG" 2>&1
# sync-ul din 3 in 3 ore n-a mai reusit nicio rulare de 7h (cron/docker/server picat)
[ -z "$(find .last-ok -mmin -420 2>/dev/null)" ] && alert "Sync-ul preturi/stoc nu a mai reusit din $(date -r .last-ok '+%F %H:%M' 2>/dev/null || echo niciodata)" "logs/$(date +%F).log" >> "$LOG" 2>&1
exit 0
