# External Footprint Checklist

Folosește acest checklist pentru partea din audit care nu poate fi dedusă doar din repo.

## Vercel / Hosting

- [ ] Domeniile producție și preview forțează HTTPS și nu servesc conținut mixt.
- [ ] Preview deployments au acces controlat și nu expun date reale public.
- [ ] Variabilele de mediu sunt separate pe `Production`, `Preview`, `Development`.
- [ ] Nu există secret values expuse în build logs, runtime logs sau UI-ul de environment variables.
- [ ] Header-ele observate în runtime corespund cu cele documentate în repo.

## Neon Auth / Postgres

- [ ] `APP_URL` (originea de incredere a Better Auth) si redirect URI-ul din Google Cloud Console sunt limitate la domeniile reale.
- [ ] Cookie policies, TTL și secure settings corespund cu fluxurile din repo.
- [ ] Rolurile DB și aplicație respectă least privilege.
- [ ] Backup, restore și retenția sunt documentate și testate.
- [ ] Tabelele `user_security_state`, `admin_audit_log` și evenimentele de plată sunt prezente și monitorizate.

## MAIB

- [ ] Allowlist-ul de IP callback este setat pentru producție și corespunde documentației MAIB curente.
- [ ] `MAIB_SIGNATURE_KEY`, `MAIB_PROJECT_SECRET`, `MAIB_RECONCILE_SECRET`, `MAIB_OPERATIONS_SECRET` sunt distincte și rotabile.
- [ ] Callback URL, reconcile URL și ops-check URL sunt protejate și nu folosesc secrete reciclate.
- [ ] Sandbox și producție sunt separate clar, fără mix de credențiale.

## Cloudinary

- [ ] Upload preset-urile sunt restrictive și nu permit upload public necontrolat.
- [ ] Folder policy corespunde prefixului `e-cinstit/`.
- [ ] Domeniile aprobate pentru import la distanță sunt documentate și controlate.

## Resend / DNS

- [ ] Domeniul de email are SPF, DKIM și DMARC valide.
- [ ] Adresele `from` și `reply-to` folosite de tranzacționale/newsletter sunt autorizate.
- [ ] Bounce/complaint handling este documentat.

## GitHub

- [ ] Branch protection este activă pentru branch-urile principale.
- [ ] Secret scanning și Dependabot/alternative echivalente sunt configurate.
- [ ] Runner-ele și workflow permissions respectă least privilege.
