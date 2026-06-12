# Mini-game "Joacă și câștigă" (Flappy-style, score → rewards) — Design

Date: 2026-06-12

## Problem

The client wants a permanent engagement feature: a hard Flappy-Bird-style
mini-game where the "bird" is the brand logo. Players earn rewards based on
score. The admin defines the rules: which score threshold grants which reward
(a discount or a specific product). Rewards are redeemed as one-time codes at
checkout. The feature must live long-term in the app: a permanent homepage
section plus a dedicated `/joc` page.

## Goals

- Canvas 2D Flappy-style game, no external game engine, brand logo as the
  player sprite. Deliberately hard: scoring even 3–5 points must feel earned.
- Admin-configurable reward rules: `score threshold → discount % | fixed
  discount | free product`.
- Server-authoritative scoring: a score that grants money-value rewards is
  never trusted from the client.
- Reward = unique one-time code redeemed at checkout, applied to the existing
  `comenzi.discount` column.
- Anyone can play; claiming a reward requires an authenticated account.
- Max 1 claimed reward per account per day (admin-adjustable).
- Permanent homepage section (teaser + top-5 leaderboard + CTA) and a full
  game page at `/joc`.

## Non-Goals

- No multiplayer, no real-time leaderboard updates (page-load fetch is enough).
- No native/app-store builds; web only, mobile-first canvas.
- No reward stacking: one code per order.
- No guest reward claims (guests play, see their score, get a login CTA).
- No general-purpose coupon system; codes exist only as game rewards (the
  checkout field validates only `joc_premii` codes).

## Key decisions (confirmed with owner, 2026-06-12)

1. Reward delivery: **unique single-use code entered at checkout**.
2. Access: **anyone plays, only authenticated users claim rewards**.
3. Claim limit: **1 reward/day per account** (admin-adjustable setting).
4. Placement: **homepage teaser section + dedicated `/joc` page**.

## Architecture

### Anti-cheat: deterministic replay validation (core invariant)

The same simulation code runs on the client (to play) and on the server (to
verify). The client never reports a score as truth; it reports *inputs*.

1. `POST /api/game/session` → server creates a `joc_sesiuni` row with a random
   `seed`, returns `{sessionId, seed}`. Obstacle layout derives
   deterministically from the seed.
2. Client runs the simulation at a **fixed timestep** (e.g. 60 ticks/s,
   accumulator pattern — render framerate independent). It records each flap
   as a tick index.
3. On game over, client sends `POST /api/game/session/:id/finish` with
   `{flapTicks: number[]}`.
4. Server re-runs the identical simulation (same shared TS module, same seed,
   same flap ticks) and computes the score itself. The replayed score is the
   only score ever stored. Any divergence is impossible by construction; an
   invalid input trace (out-of-order ticks, absurd length, session expired)
   → status `respinsa`.

Shared module: `src/features/game/engine/` — pure, deterministic, no DOM, no
floating-point ambiguity traps (integer tick counts, fixed constants; physics
in plain number math is deterministic across V8 client/server since both run
the same operations in the same order).

### Data model (3 new tables, naming consistent with existing schema)

- `joc_reguli_premii` — admin rules.
  `id, scor_minim int, tip_premiu enum('discount_procent','discount_fix','produs'),
  valoare numeric(12,2) (percent or MDL; null for produs),
  varianta_produs_id FK nullable (required when tip='produs'),
  valabilitate_zile int default 7, este_activa bool, createdAt/updatedAt/deletedAt`.
  The highest `scor_minim` ≤ score wins.
- `joc_sesiuni` — one row per game run.
  `id, user_id text nullable, seed text, status enum('activa','validata','respinsa'),
  scor int nullable, started_at, finished_at, expira_la`.
  Leaderboard = top validated scores (display name from the users table;
  guests shown as "Anonim", excluded from claiming).
- `joc_premii` — claimed rewards.
  `id, user_id, regula_id FK, sesiune_id FK unique, cod text unique (crypto-random,
  format JOC-XXXX-XXXX), status enum('activ','folosit','expirat'),
  expira_la, comanda_id FK nullable, createdAt`.
  `sesiune_id unique` ⇒ one claim per game run, enforced by the DB.

Storefront settings gain two keys: game enabled (bool), claims/day limit (int).

### API surface

- `POST /api/game/session` — start (rate-limited per IP + per user).
- `POST /api/game/session/:id/finish` — submit input trace; replay-validate;
  returns validated score + best matching active rule (if any).
- `POST /api/game/session/:id/claim` — auth required; checks daily limit,
  session ownership, session not already claimed; creates `joc_premii` row,
  returns the code. Atomic (transaction + unique constraints).
- `GET /api/game/leaderboard` — top N validated scores (cached, revalidate ~60s).
- Admin server actions (existing admin-auth pattern): rules CRUD, rewards
  list, settings, leaderboard moderation (delete a score).

### Checkout integration

- Checkout gets a "Cod promoțional" field. Validation: code exists, status
  `activ`, not expired, belongs to the logged-in user.
- `discount_procent` / `discount_fix` → computed amount written to
  `comenzi.discount` (clamped to order subtotal).
- `produs` → code is valid only if the linked variant is in the cart; discount
  equals that variant's current line price (product becomes free).
- Code is marked `folosit` + `comanda_id` set in the same transaction that
  creates the order. Order placement failure rolls the code back to `activ`.

### Game design / difficulty

- Canvas 2D, DPR-aware, ~430×640 logical viewport, tap (mobile) or
  click/Space (desktop).
- Player sprite: brand logo (`public/` asset, with plain-circle fallback).
- Hard tuning, all constants in one `DIFFICULTY` config object:
  strong gravity, modest flap impulse, narrow gap that shrinks with score,
  scroll speed ramping with score, slight vertical gap drift at higher scores.
- Death → score screen: validated score, earned reward tier (or "atinge X
  puncte pentru premiu"), claim button (or login CTA), retry button.

### Admin UI (`/dashboard/joc`)

- Rules table: CRUD with the existing form patterns; product picker reuses the
  admin product search. Validation: thresholds unique, value required per type.
- Rewards tab: claimed codes with status, user, order link; manual expire.
- Settings: game on/off, claims/day.
- Audit: rule mutations logged via the existing admin audit log helper.

### Homepage section

- Permanent section on `(site)/page.tsx`: brand-styled teaser (CSS-animated
  logo bobbing between pipes — no canvas on the homepage), top-5 leaderboard
  (server-rendered, cached), CTA → `/joc`. Hidden entirely when the admin
  toggles the game off.

## Anti-abuse summary

- Score always recomputed server-side from inputs (replay).
- Session expiry (10 min), one unclaimed finish per session, `sesiune_id`
  unique in `joc_premii`.
- Claims: auth-only, 1/day per account (DB-checked in the claim transaction).
- Rate limits on session creation per IP and per user (reuse the existing
  rate-limit helper used by guest COD).
- Codes: crypto-random, single-use, expiring, owner-bound.

## Error handling

- Finish on expired/foreign/already-finished session → 409 with a clear
  message; client shows "sesiune expirată — joacă din nou".
- Claim over daily limit → 429-style response; client shows the limit and the
  next eligible time.
- Checkout code errors are field-level validation messages (invalid, expired,
  used, wrong owner, product not in cart).

## Testing

- Engine: unit tests — determinism (same seed+inputs ⇒ same score, twice),
  collision/scoring edge cases, gap-shrink bounds.
- Replay validation: tampered traces (extra flaps, reordered ticks, truncated)
  must never yield a higher score than the honest replay.
- Claim flow: daily-limit race (two parallel claims ⇒ one succeeds), expired
  session, guest claim rejected.
- Checkout: each reward type applied correctly; code single-use under
  parallel order placement; rollback on failed order.
- E2E (Playwright, existing setup): play-lose-claim-redeem happy path with a
  test-only deterministic seed.

## Rollout

1. Schema + migrations.
2. Engine module + unit tests.
3. API routes + replay validation.
4. Game page `/joc` + score/claim UI.
5. Checkout code field + order integration.
6. Admin dashboard section.
7. Homepage section.
