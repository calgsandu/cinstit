# Runbook Operațional MAIB Direct Pay

## Surse de adevăr

1. Callback-ul MAIB validat criptografic.
2. Verificarea server-to-server prin `pay-info`.
3. Starea finală din `plati` și `comenzi`.

Redirect-ul browserului (`okUrl` / `failUrl`) nu este sursa de adevăr.

## Dashboard și endpoint-uri utile

- Dashboard operațional admin: `/dashboard/plati`
- Reconciliere MAIB: `/api/payments/maib/reconcile`
- Verificare alertare: `/api/payments/maib/ops-check`
- Callback MAIB: `/api/payments/maib/callback`

## Când o comandă poate fi tratată ca plătită

Comanda poate fi tratată ca plătită doar dacă:

1. `plati.status = reusita`
2. `comenzi.status = platita`
3. `gatewayStatus = OK`
4. Nu există mismatch de sumă / monedă / orderId

Dacă `plati.status = suspecta`, nu livra și nu interveni manual fără verificare.

## Procedură: comandă pending prea mult timp

1. Deschide `/dashboard/plati`.
2. Identifică `orderPublicId` și `providerPayId`.
3. Rulează reconcilierea:
   - `GET /api/payments/maib/reconcile`
4. Reîncarcă dashboard-ul.
5. Dacă plata rămâne pending:
   - verifică dacă există `lastCallbackAt`
   - verifică dacă există incidente de callback
   - nu marca manual comanda drept plătită fără confirmare MAIB

## Procedură: callback lipsă

1. Verifică `/dashboard/plati`:
   - `Pending fără callback`
   - `Callback incidents`
2. Verifică IP policy și semnătura callback-ului.
3. Rulează `ops-check`.
4. Rulează `reconcile`.
5. Dacă `pay-info` confirmă `OK`, sistemul trebuie să sincronizeze plata prin reconciliere.
6. Dacă nici `callback`, nici `pay-info` nu confirmă plata, comanda rămâne pending sau expirată.

## Procedură: plată suspectă

1. Deschide `/dashboard/plati`.
2. Verifică:
   - `orderPublicId`
   - `providerPayId`
   - `gatewayStatus`
   - `gatewayStatusMessage`
3. Compară manual suma și moneda cu comanda internă.
4. Dacă există mismatch:
   - nu livra
   - nu modifica manual statusul în `platita`
   - escaladează cazul

## Procedură: callback invalid / IP neautorizat

1. Verifică secțiunea `Callback incidents`.
2. Dacă există spike:
   - rulează `POST /api/payments/maib/ops-check` pentru alertare
   - verifică reverse proxy / CDN / headers
   - confirmă că `MAIB_CALLBACK_IP_POLICY` este setat corect
3. Nu dezactiva verificarea semnăturii.
4. Nu muta sistemul pe `signature_only` în producție fără motiv clar și aprobat.

## Procedură: DB transaction a eșuat după confirmare

1. Nu reexecuta manual livrarea.
2. Rulează `reconcile`.
3. Verifică dacă `plati` și `comenzi` s-au sincronizat corect.
4. Dacă plata este `OK` la MAIB dar comanda nu este `platita` intern:
   - tratează cazul ca incident operațional
   - corectează doar după verificare explicită a `pay-info`

## Cine poate interveni

- Doar adminii autentificați pot accesa dashboard-ul.
- Pentru intervenții financiare viitoare:
  - adaugă 2FA
  - adaugă reauth pentru acțiuni sensibile
  - păstrează audit trail

## Checklist minim zilnic

1. Verifică `/dashboard/plati`
2. Rulează `ops-check`
3. Verifică dacă există:
   - pending prea vechi
   - pending fără callback
   - callback-uri invalide
   - plăți suspecte
4. Rulează reconcilierea dacă apar anomalii
