# Security Audit Baseline

Acest director ține partea executabilă și documentară a auditului de securitate pentru `e-cinstit`.

## Comenzi

```bash
pnpm security:static
pnpm test:auth
pnpm security:e2e
pnpm audit:inventory
```

## Conținut

- `repo-baseline.md` rezumă controalele confirmate direct din repo și limitele lor.
- `external-footprint-checklist.md` acoperă controalele care trebuie validate în Vercel/hosting, Neon, MAIB, Cloudinary, Resend și GitHub.
- `staging-validation-checklist.md` este checklist-ul de validare dinamică pe staging/preview.
- `audit-workbook.md` este workbook-ul pentru executive summary, evidențe, risk register, remediation backlog și retest.

## Reguli de verdict

- Verdictul final este blocat dacă există findings `Critical` sau `High` deschise.
- Findings `Medium` pot rămâne doar cu owner, remediere și termen explicit.
- Un verdict bazat doar pe repo nu este suficient pentru `full footprint`; checklist-urile externe și validarea pe staging trebuie completate.
