#!/bin/bash
# Inclus cu `source` din run.sh si nightly.sh (/opt/cinstit-sync/alert.sh).
# refresh_app_env: cheile Resend/Cloudinary + adresa de admin se iau la fiecare rulare din
# containerul aplicatiei (Coolify) in app.env -> o cheie schimbata in Coolify ajunge si aici.
refresh_app_env() {
  local app
  app=$(docker ps --format '{{.Names}}' | grep alsh2f1hvnzvjzwx35ohnemh | head -1)
  [ -n "$app" ] || return 0
  ( umask 077; docker exec "$app" printenv \
    | grep -E '^(CLOUDINARY_(CLOUD_NAME|API_KEY|API_SECRET)|RESEND_API_KEY|ADMIN_ORDER_NOTIFICATION_(EMAIL|FROM_EMAIL))=' \
    > /opt/cinstit-sync/app.env.new ) && mv /opt/cinstit-sync/app.env.new /opt/cinstit-sync/app.env
}
# alert: email prin Resend la adresa care primeste comenzile. env/app.env sunt in format
# docker --env-file (valori fara ghilimele) -> citite din Python, nu cu `source`.
# Cel mult un email la 12 ore, ca un furnizor picat sa nu umple inbox-ul.
#   alert "<subiect>" <fisier-log>
alert() {
  local stamp=/opt/cinstit-sync/.alert-stamp
  [ -n "$(find "$stamp" -mmin -720 2>/dev/null)" ] && return 0
  python3 - "$1" "$2" <<'PY' && touch "$stamp"
import json, sys, urllib.request
subject, log = sys.argv[1], sys.argv[2]
env = {}
for f in ("/opt/cinstit-sync/env", "/opt/cinstit-sync/app.env"):
    env.update(l.rstrip("\n").split("=", 1) for l in open(f) if "=" in l)
try:
    tail = "".join(open(log, encoding="utf-8", errors="replace").readlines()[-40:])
except OSError:
    tail = "(fara log)"
body = json.dumps({
    "from": env["ADMIN_ORDER_NOTIFICATION_FROM_EMAIL"],
    "to": [env["ADMIN_ORDER_NOTIFICATION_EMAIL"]],
    "subject": f"[cinstit.md] {subject}",
    "text": f"{subject}\n\nPreturile/stocul de pe site pot fi vechi pana se rezolva.\n"
            f"Log complet pe server: {log}\n\nUltimele linii:\n\n{tail}",
}).encode()
req = urllib.request.Request("https://api.resend.com/emails", data=body, headers={
    "Authorization": f"Bearer {env['RESEND_API_KEY']}", "Content-Type": "application/json",
    "User-Agent": "cinstit-sync"})
print("alerta email:", urllib.request.urlopen(req, timeout=30).status)
PY
}
