# Staging Validation Checklist

Acest checklist este pentru rularea auditului dinamic pe staging sau preview cu configurație cât mai apropiată de producție.

## HTTP și browser posture

- [ ] Verifică `Strict-Transport-Security`, `Content-Security-Policy`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, `X-Content-Type-Options`.
- [ ] Confirmă `Cache-Control: no-store` pe răspunsurile sensibile.
- [ ] Confirmă cookie flags pentru sesiune și guest cart (`HttpOnly`, `Secure`, `SameSite`).

## Auth și admin

- [ ] Accesul la `/account` și `/dashboard` fără sesiune este redirecționat corect.
- [ ] Nu există privilege escalation între user obișnuit și admin.
- [ ] Redirect-urile post-auth nu acceptă URL extern sau malformed.
- [ ] Acțiunile admin critice sunt jurnalizate și rate-limited.

## Payments și webhooks

- [ ] Callback MAIB valid este acceptat și persistat o singură dată.
- [ ] Callback cu semnătură invalidă este respins și jurnalizat.
- [ ] Callback din IP neautorizat nu produce efect de business.
- [ ] Replay pe callback sau reconcile nu poate modifica starea plății în mod nevalid.

## Public surfaces

- [ ] `search/suggestions` aplică rate limiting și nu expune date neașteptate.
- [ ] `newsletter/unsubscribe` acceptă doar token valid și nu permite alterarea altui subscriber.
- [ ] `account/export-data` nu răspunde pentru utilizator neautentificat.
- [ ] `admin/upload-image` blochează URL-uri ne-HTTPS, credentialed, IP directe și host-uri private/interne.

## Observability

- [ ] Evenimentele de callback invalid și alertele operaționale apar în logs/monitoring.
- [ ] Se poate corela o mutație admin cu actor, timp și entitate afectată.
