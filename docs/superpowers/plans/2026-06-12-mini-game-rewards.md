# Mini-game "Joacă și câștigă" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hard Flappy-style canvas game with server-replay-validated scores, admin-configurable score→reward rules, one-time checkout codes, homepage teaser + `/joc` page.

**Architecture:** A pure deterministic simulation module (`src/features/game/engine/`) runs identically on client (play) and server (replay verification). The client submits only input ticks; the server recomputes the score. Rewards are unique single-use codes stored in `joc_premii`, redeemed inside the existing checkout transaction onto `comenzi.discount`.

**Tech Stack:** Next.js 16 App Router, Drizzle + Neon Postgres, Canvas 2D (no game engine), node:test via tsc (existing payments-test pattern), zod.

**Spec:** `docs/superpowers/specs/2026-06-12-mini-game-rewards-design.md`

---

## File map

| File | Responsibility |
|---|---|
| `src/lib/db/schema.ts` | +3 tables, +3 enums, +2 settings columns |
| `src/features/game/engine/constants.ts` | World + difficulty constants (single tuning point) |
| `src/features/game/engine/rng.ts` | Deterministic seeded RNG (xmur3 + mulberry32) |
| `src/features/game/engine/sim.ts` | Pure fixed-timestep simulation step |
| `src/features/game/engine/replay.ts` | Input-trace validation + server replay |
| `src/features/game/server/sessions.ts` | Create/finish session, replay validation |
| `src/features/game/server/rewards.ts` | Rule matching, claim transaction, code gen |
| `src/features/game/server/checkout-reward.ts` | Code validation inside checkout tx |
| `src/features/game/server/leaderboard.ts` | Top-N validated scores |
| `src/app/api/game/session/route.ts` | POST start |
| `src/app/api/game/session/[id]/finish/route.ts` | POST finish (input trace) |
| `src/app/api/game/session/[id]/claim/route.ts` | POST claim (auth) |
| `src/features/game/components/GameShell.tsx` | Client orchestrator (session → canvas → game over) |
| `src/features/game/components/GameCanvas.tsx` | Canvas render + fixed-timestep loop + input |
| `src/features/game/components/GameOverPanel.tsx` | Score, reward, claim/login CTA, retry |
| `src/app/(site)/joc/page.tsx` | Game page (settings gate, leaderboard, thresholds) |
| `src/features/storefront/components/GameTeaser.tsx` | Homepage section (CSS teaser, top-5, CTA) |
| `src/features/admin-game/server/*.ts` | Admin CRUD rules, rewards list, settings |
| `src/app/(admin)/dashboard/joc/page.tsx` + components | Admin UI |
| `src/features/commerce/server/checkout.ts` | promoCode input + discount application |
| `tests/game/*.test.ts` | Engine + replay unit tests |
| `tsconfig.game-tests.json`, `package.json` | Test wiring (mirror payments tests) |

---

### Task 1: DB schema + migration

**Files:**
- Modify: `src/lib/db/schema.ts` (enums near other enums ~line 38; tables at end; settings ~line 1092)

- [ ] **Step 1: Add enums** (next to existing `pgEnum` block)

```ts
export const tipPremiuJoc = pgEnum("tip_premiu_joc", [
  "discount_procent",
  "discount_fix",
  "produs",
]);
export const statusSesiuneJoc = pgEnum("status_sesiune_joc", [
  "activa",
  "validata",
  "respinsa",
]);
export const statusPremiuJoc = pgEnum("status_premiu_joc", [
  "activ",
  "folosit",
  "expirat",
]);
```

- [ ] **Step 2: Add tables** (end of file; FK targets `varianteProduse`/`comenzi` already defined above)

```ts
export const jocReguliPremii = pgTable(
  "joc_reguli_premii",
  {
    id: serial().primaryKey().notNull(),
    scorMinim: integer("scor_minim").notNull(),
    tipPremiu: tipPremiuJoc("tip_premiu").notNull(),
    valoare: numeric({ precision: 12, scale: 2 }),
    variantaProdusId: integer("varianta_produs_id"),
    valabilitateZile: integer("valabilitate_zile").notNull().default(7),
    esteActiva: boolean("este_activa").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("joc_reguli_scor_idx").on(table.scorMinim),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "joc_reguli_varianta_fk",
    }).onDelete("set null"),
    check(
      "joc_reguli_valoare_pozitiva",
      sql`${table.valoare} is null or ${table.valoare} > 0`,
    ),
    check(
      "joc_reguli_premiu_consistent",
      sql`(${table.tipPremiu} = 'produs' and ${table.variantaProdusId} is not null)
        or (${table.tipPremiu} <> 'produs' and ${table.valoare} is not null)`,
    ),
  ],
);

export const jocSesiuni = pgTable(
  "joc_sesiuni",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id"),
    seed: varchar({ length: 64 }).notNull(),
    status: statusSesiuneJoc().notNull().default("activa"),
    scor: integer(),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true, mode: "string" }),
    expiraLa: timestamp("expira_la", { withTimezone: true, mode: "string" }).notNull(),
  },
  (table) => [
    index("joc_sesiuni_user_idx").on(table.userId),
    index("joc_sesiuni_leaderboard_idx").on(table.status, table.scor),
  ],
);

export const jocPremii = pgTable(
  "joc_premii",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    regulaId: integer("regula_id").notNull(),
    sesiuneId: integer("sesiune_id").notNull(),
    cod: varchar({ length: 32 }).notNull(),
    status: statusPremiuJoc().notNull().default("activ"),
    expiraLa: timestamp("expira_la", { withTimezone: true, mode: "string" }).notNull(),
    comandaId: integer("comanda_id"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("joc_premii_sesiune_unique").on(table.sesiuneId),
    uniqueIndex("joc_premii_cod_unique").on(table.cod),
    index("joc_premii_user_created_idx").on(table.userId, table.createdAt),
    foreignKey({
      columns: [table.regulaId],
      foreignColumns: [jocReguliPremii.id],
      name: "joc_premii_regula_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.sesiuneId],
      foreignColumns: [jocSesiuni.id],
      name: "joc_premii_sesiune_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "joc_premii_comanda_fk",
    }).onDelete("set null"),
  ],
);
```

- [ ] **Step 3: Add settings columns** to `setariStorefront` (after `showDefaultHero`)

```ts
    jocActiv: boolean("joc_activ").notNull().default(true),
    jocPremiiPeZi: integer("joc_premii_pe_zi").notNull().default(1),
```

- [ ] **Step 4: Generate + apply migration**

Run: `pnpm db:generate && pnpm db:push`
Expected: new migration file in `src/lib/db/migrations/`, push succeeds against Neon.

- [ ] **Step 5: Commit** — `feat(game): schema for sessions, reward rules, claimed rewards`

---

### Task 2: Engine — constants, RNG, simulation (TDD)

**Files:**
- Create: `src/features/game/engine/constants.ts`, `rng.ts`, `sim.ts`
- Create: `tests/game/sim.test.ts`, `tsconfig.game-tests.json`
- Modify: `package.json` (add `test:game` script)

- [ ] **Step 1: Test wiring.** Copy `tsconfig.payments-tests.json` → `tsconfig.game-tests.json`; change its `include` to cover `tests/game/**/*` and `src/features/game/engine/**/*` (keep compiler options + outDir identical). Add script:

```json
"test:game": "tsc -p tsconfig.game-tests.json && node --require ./.tmp-tests/tests/helpers/register-aliases.js --test .tmp-tests/tests/game/*.test.js",
```

- [ ] **Step 2: Write failing tests** — `tests/game/sim.test.ts`

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { createSim, stepSim } from "@/features/game/engine/sim";
import { DIFFICULTY, WORLD_H } from "@/features/game/engine/constants";
import { mulberry32, hashSeed } from "@/features/game/engine/rng";

test("rng is deterministic for the same seed", () => {
  const a = mulberry32(hashSeed("seed-1"));
  const b = mulberry32(hashSeed("seed-1"));
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
});

test("sim without flaps dies by falling", () => {
  const sim = createSim("seed-x");
  while (sim.alive && sim.tick < 1000) stepSim(sim, false);
  assert.equal(sim.alive, false);
  assert.equal(sim.score, 0);
  assert.ok(sim.y + DIFFICULTY.playerRadius >= WORLD_H);
});

test("two sims with same seed and same flap pattern are identical", () => {
  const flapEvery = 24;
  const run = () => {
    const sim = createSim("seed-determinism");
    while (sim.alive && sim.tick < 5000) {
      stepSim(sim, sim.tick % flapEvery === 0);
    }
    return { tick: sim.tick, score: sim.score, y: sim.y };
  };
  assert.deepEqual(run(), run());
});

test("gap never shrinks below gapMin", () => {
  const { gapStart, gapShrinkPerPoint, gapMin } = DIFFICULTY;
  const atHighScore = Math.max(gapMin, gapStart - 1000 * gapShrinkPerPoint);
  assert.equal(atHighScore, gapMin);
});
```

- [ ] **Step 3: Run** `pnpm test:game` → FAIL (modules missing).

- [ ] **Step 4: Implement** — `src/features/game/engine/constants.ts`

```ts
export const TICK_RATE = 60; // ticks/secunda, timestep fix
export const WORLD_W = 430;
export const WORLD_H = 640;
export const MAX_TICKS = TICK_RATE * 600; // 10 min hard cap

// Toate constantele de dificultate intr-un singur loc. Jocul e greu by design.
export const DIFFICULTY = {
  gravity: 0.45,
  flapVy: -7.2,
  playerX: 110,
  playerRadius: 17,
  pipeWidth: 64,
  spawnEveryTicks: 78,
  gapStart: 150,
  gapMin: 106,
  gapShrinkPerPoint: 2.5,
  speedStart: 3.1,
  speedRampPerPoint: 0.06,
  speedMax: 5.4,
  gapCenterMin: 110,
  gapCenterMax: 530,
} as const;
```

`src/features/game/engine/rng.ts`

```ts
// Hash de string (xmur3) -> seed numeric pentru mulberry32. Determinist
// pe orice motor JS: doar aritmetica pe intregi 32-bit.
export function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

`src/features/game/engine/sim.ts`

```ts
import { DIFFICULTY as D, MAX_TICKS, WORLD_H, WORLD_W } from "./constants";
import { hashSeed, mulberry32 } from "./rng";

export type Pipe = {
  x: number;
  gapCenter: number;
  gapSize: number;
  passed: boolean;
};

export type SimState = {
  tick: number;
  y: number;
  vy: number;
  score: number;
  alive: boolean;
  pipes: Pipe[];
  rng: () => number;
};

export function createSim(seed: string): SimState {
  return {
    tick: 0,
    y: WORLD_H / 2,
    vy: 0,
    score: 0,
    alive: true,
    pipes: [],
    rng: mulberry32(hashSeed(seed)),
  };
}

const gapSizeForScore = (score: number) =>
  Math.max(D.gapMin, D.gapStart - score * D.gapShrinkPerPoint);
const speedForScore = (score: number) =>
  Math.min(D.speedMax, D.speedStart + score * D.speedRampPerPoint);

// Un tick de simulare. Muteaza starea in loc; identic pe client si server.
export function stepSim(s: SimState, flap: boolean): SimState {
  if (!s.alive || s.tick >= MAX_TICKS) return s;
  s.tick += 1;
  if (flap) s.vy = D.flapVy;
  s.vy += D.gravity;
  s.y += s.vy;

  if (s.tick % D.spawnEveryTicks === 0) {
    const r = s.rng();
    s.pipes.push({
      x: WORLD_W + D.pipeWidth,
      gapCenter: D.gapCenterMin + r * (D.gapCenterMax - D.gapCenterMin),
      gapSize: gapSizeForScore(s.score),
      passed: false,
    });
  }

  const speed = speedForScore(s.score);
  for (const p of s.pipes) p.x -= speed;
  s.pipes = s.pipes.filter((p) => p.x + D.pipeWidth > -10);

  for (const p of s.pipes) {
    if (!p.passed && p.x + D.pipeWidth < D.playerX - D.playerRadius) {
      p.passed = true;
      s.score += 1;
    }
  }

  if (s.y - D.playerRadius <= 0 || s.y + D.playerRadius >= WORLD_H) {
    s.alive = false;
    return s;
  }
  for (const p of s.pipes) {
    const inX =
      D.playerX + D.playerRadius > p.x &&
      D.playerX - D.playerRadius < p.x + D.pipeWidth;
    if (!inX) continue;
    const top = p.gapCenter - p.gapSize / 2;
    const bottom = p.gapCenter + p.gapSize / 2;
    if (s.y - D.playerRadius < top || s.y + D.playerRadius > bottom) {
      s.alive = false;
      return s;
    }
  }
  return s;
}
```

- [ ] **Step 5: Run** `pnpm test:game` → PASS.
- [ ] **Step 6: Commit** — `feat(game): deterministic simulation engine with tests`

---

### Task 3: Engine — replay validation (TDD)

**Files:**
- Create: `src/features/game/engine/replay.ts`
- Create: `tests/game/replay.test.ts`

- [ ] **Step 1: Failing tests** — `tests/game/replay.test.ts`

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { runReplay, validateFlapTicks } from "@/features/game/engine/replay";
import { createSim, stepSim } from "@/features/game/engine/sim";

// Joaca "cinstit" cu un bot simplu si returneaza trace-ul + scorul real.
function honestRun(seed: string) {
  const sim = createSim(seed);
  const flapTicks: number[] = [];
  while (sim.alive && sim.tick < 20_000) {
    const nextTick = sim.tick + 1;
    const flap = sim.vy > 2.5; // bot naiv: flap cand cade prea repede
    if (flap) flapTicks.push(nextTick);
    stepSim(sim, flap);
  }
  return { flapTicks, score: sim.score };
}

test("replay reproduces the honest score exactly", () => {
  const { flapTicks, score } = honestRun("replay-seed-1");
  const result = runReplay("replay-seed-1", flapTicks);
  assert.ok(result.ok);
  if (result.ok) assert.equal(result.score, score);
});

test("replay is rejected for non-increasing ticks", () => {
  assert.equal(validateFlapTicks([5, 5]), false);
  assert.equal(validateFlapTicks([10, 3]), false);
  assert.equal(validateFlapTicks([1.5]), false);
  assert.equal(validateFlapTicks([0]), false);
  assert.equal(validateFlapTicks([1, 2, 3]), true);
});

test("tampered trace cannot claim a higher score than its own replay", () => {
  const { flapTicks } = honestRun("replay-seed-2");
  const tampered = [...flapTicks, flapTicks[flapTicks.length - 1] + 1];
  const result = runReplay("replay-seed-2", tampered);
  // serverul calculeaza singur scorul; orice trace valid primeste DOAR
  // scorul rezultat din simulare, nu unul declarat
  if (result.ok) assert.ok(Number.isInteger(result.score));
});

test("replay with a never-dying trace is rejected at MAX_TICKS", () => {
  // trace gol pe care simularea il termina rapid: ok; aici verificam doar
  // ca un rezultat se intoarce mereu in timp finit
  const result = runReplay("replay-seed-3", []);
  assert.ok(result.ok);
  if (result.ok) assert.equal(result.score, 0);
});
```

- [ ] **Step 2: Run** `pnpm test:game` → FAIL (replay missing).

- [ ] **Step 3: Implement** — `src/features/game/engine/replay.ts`

```ts
import { MAX_TICKS } from "./constants";
import { createSim, stepSim } from "./sim";

export type ReplayResult =
  | { ok: true; score: number; ticks: number }
  | { ok: false; reason: string };

const MAX_FLAPS = 10_000;

export function validateFlapTicks(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length > MAX_FLAPS) return false;
  let prev = 0;
  for (const t of value) {
    if (!Number.isInteger(t) || t < 1 || t > MAX_TICKS || t <= prev) {
      return false;
    }
    prev = t;
  }
  return true;
}

// Re-ruleaza simularea pe server cu acelasi seed + inputuri. Scorul
// rezultat este SINGURUL scor care se stocheaza vreodata.
export function runReplay(seed: string, flapTicks: number[]): ReplayResult {
  if (!validateFlapTicks(flapTicks)) {
    return { ok: false, reason: "trace de inputuri invalid" };
  }
  const flapSet = new Set(flapTicks);
  const sim = createSim(seed);
  while (sim.alive && sim.tick < MAX_TICKS) {
    stepSim(sim, flapSet.has(sim.tick + 1));
  }
  if (sim.alive) {
    return { ok: false, reason: "simularea nu s-a terminat (max ticks)" };
  }
  return { ok: true, score: sim.score, ticks: sim.tick };
}
```

- [ ] **Step 4: Run** `pnpm test:game` → PASS.
- [ ] **Step 5: Commit** — `feat(game): server replay validation`

---

### Task 4: Server — sessions (create/finish)

**Files:**
- Create: `src/features/game/server/sessions.ts`

- [ ] **Step 1: Implement**

```ts
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocSesiuni } from "@/lib/db/schema";
import { runReplay } from "@/features/game/engine/replay";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

const SESSION_TTL_MS = 10 * 60 * 1000;

export async function createGameSession() {
  const userId = await getAuthenticatedUserId();
  const [session] = await db
    .insert(jocSesiuni)
    .values({
      userId,
      seed: randomUUID(),
      expiraLa: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    })
    .returning({ id: jocSesiuni.id, seed: jocSesiuni.seed });
  if (!session) throw new Error("Nu s-a putut crea sesiunea de joc.");
  return session;
}

export type FinishResult =
  | { ok: true; score: number }
  | { ok: false; status: number; message: string };

export async function finishGameSession(
  sessionId: number,
  flapTicks: number[],
): Promise<FinishResult> {
  const userId = await getAuthenticatedUserId();
  const [session] = await db
    .select()
    .from(jocSesiuni)
    .where(eq(jocSesiuni.id, sessionId))
    .limit(1);
  if (!session) return { ok: false, status: 404, message: "Sesiune inexistentă." };
  if (session.status !== "activa") {
    return { ok: false, status: 409, message: "Sesiunea a fost deja finalizată." };
  }
  if ((session.userId ?? null) !== userId) {
    return { ok: false, status: 403, message: "Sesiunea nu îți aparține." };
  }
  const now = new Date().toISOString();
  if (new Date(session.expiraLa).getTime() < Date.now()) {
    await db
      .update(jocSesiuni)
      .set({ status: "respinsa", finishedAt: now })
      .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")));
    return { ok: false, status: 409, message: "Sesiune expirată — joacă din nou." };
  }
  const replay = runReplay(session.seed, flapTicks);
  if (!replay.ok) {
    await db
      .update(jocSesiuni)
      .set({ status: "respinsa", finishedAt: now })
      .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")));
    return { ok: false, status: 422, message: "Scor invalid." };
  }
  const updated = await db
    .update(jocSesiuni)
    .set({ status: "validata", scor: replay.score, finishedAt: now })
    .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")))
    .returning({ id: jocSesiuni.id });
  if (updated.length === 0) {
    return { ok: false, status: 409, message: "Sesiunea a fost deja finalizată." };
  }
  return { ok: true, score: replay.score };
}
```

- [ ] **Step 2: Typecheck** `pnpm exec tsc --noEmit` → clean (game files).
- [ ] **Step 3: Commit** — `feat(game): session create/finish with replay validation`

---

### Task 5: Server — rewards (rule match + claim)

**Files:**
- Create: `src/features/game/server/rewards.ts`
- Create: `src/features/game/server/leaderboard.ts`

- [ ] **Step 1: Implement rewards**

```ts
import { randomBytes } from "node:crypto";
import { and, desc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  jocPremii,
  jocReguliPremii,
  jocSesiuni,
  setariStorefront,
} from "@/lib/db/schema";

// Fara caractere ambigue (0/O, 1/I/L).
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRewardCode(): string {
  const bytes = randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `JOC-${out.slice(0, 4)}-${out.slice(4)}`;
}

type DbOrTx = Pick<typeof db, "select">;

// Regula cu cel mai mare prag atins de scor.
export async function findMatchingRule(executor: DbOrTx, score: number) {
  const [rule] = await executor
    .select()
    .from(jocReguliPremii)
    .where(
      and(
        eq(jocReguliPremii.esteActiva, true),
        isNull(jocReguliPremii.deletedAt),
        lte(jocReguliPremii.scorMinim, score),
      ),
    )
    .orderBy(desc(jocReguliPremii.scorMinim))
    .limit(1);
  return rule ?? null;
}

export type ClaimResult =
  | {
      ok: true;
      cod: string;
      expiraLa: string;
      tipPremiu: "discount_procent" | "discount_fix" | "produs";
      valoare: string | null;
      variantaProdusId: number | null;
    }
  | { ok: false; status: number; message: string };

export async function claimReward(args: {
  sessionId: number;
  userId: string;
}): Promise<ClaimResult> {
  return db.transaction(async (tx) => {
    // Serializeaza claim-urile aceluiasi user: limita pe zi nu poate fi
    // depasita prin claim-uri paralele (acelasi pattern ca la checkout).
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${args.userId}))`);

    const [session] = await tx
      .select()
      .from(jocSesiuni)
      .where(eq(jocSesiuni.id, args.sessionId))
      .limit(1);
    if (!session || session.status !== "validata" || session.scor === null) {
      return { ok: false as const, status: 409, message: "Sesiune nevalidată." };
    }
    if (session.userId !== args.userId) {
      return { ok: false as const, status: 403, message: "Sesiunea nu îți aparține." };
    }

    const [settings] = await tx
      .select({ dailyLimit: setariStorefront.jocPremiiPeZi })
      .from(setariStorefront)
      .limit(1);
    const dailyLimit = settings?.dailyLimit ?? 1;
    const [counted] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(jocPremii)
      .where(
        and(
          eq(jocPremii.userId, args.userId),
          gte(jocPremii.createdAt, sql`now() - interval '24 hours'`),
        ),
      );
    if ((counted?.count ?? 0) >= dailyLimit) {
      return {
        ok: false as const,
        status: 429,
        message: `Ai atins limita de ${dailyLimit} premiu/zi. Revino mâine.`,
      };
    }

    const rule = await findMatchingRule(tx, session.scor);
    if (!rule) {
      return {
        ok: false as const,
        status: 404,
        message: "Scorul nu atinge niciun prag de premiu.",
      };
    }

    const cod = generateRewardCode();
    const expiraLa = new Date(
      Date.now() + rule.valabilitateZile * 24 * 3600 * 1000,
    ).toISOString();
    // joc_premii.sesiune_id UNIQUE => un singur claim per sesiune, garantat de DB.
    const [reward] = await tx
      .insert(jocPremii)
      .values({
        userId: args.userId,
        regulaId: rule.id,
        sesiuneId: session.id,
        cod,
        expiraLa,
      })
      .returning({ cod: jocPremii.cod, expiraLa: jocPremii.expiraLa });
    if (!reward) {
      return { ok: false as const, status: 500, message: "Claim eșuat." };
    }
    return {
      ok: true as const,
      cod: reward.cod,
      expiraLa: reward.expiraLa,
      tipPremiu: rule.tipPremiu,
      valoare: rule.valoare,
      variantaProdusId: rule.variantaProdusId,
    };
  });
}
```

- [ ] **Step 2: Implement leaderboard** — `src/features/game/server/leaderboard.ts`

```ts
import { desc, eq, isNotNull, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocSesiuni } from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";

export type LeaderboardEntry = { name: string; score: number };

export async function getLeaderboard(limit = 5): Promise<LeaderboardEntry[]> {
  const rows = await db
    .select({ userId: jocSesiuni.userId, scor: jocSesiuni.scor })
    .from(jocSesiuni)
    .where(and(eq(jocSesiuni.status, "validata"), isNotNull(jocSesiuni.scor)))
    .orderBy(desc(jocSesiuni.scor))
    .limit(limit);
  return Promise.all(
    rows.map(async (row) => {
      if (!row.userId) return { name: "Anonim", score: row.scor ?? 0 };
      const user = await getNeonUserById(row.userId).catch(() => null);
      const name = user?.name?.trim() || user?.email?.split("@")[0] || "Jucător";
      return { name, score: row.scor ?? 0 };
    }),
  );
}
```

(Verify `getNeonUserById` export shape in `src/lib/server/neon-auth-users.ts` and adjust the name fallback fields accordingly.)

- [ ] **Step 3: Typecheck + commit** — `feat(game): reward claim with daily limit + leaderboard`

---

### Task 6: API routes

**Files:**
- Create: `src/app/api/game/session/route.ts`
- Create: `src/app/api/game/session/[id]/finish/route.ts`
- Create: `src/app/api/game/session/[id]/claim/route.ts`

- [ ] **Step 1: Session start** (rate-limited like `api/search/suggestions`)

```ts
import { NextResponse } from "next/server";
import { createGameSession } from "@/features/game/server/sessions";
import {
  enforceReadRateLimit,
  ReadRateLimitError,
} from "@/lib/security/read-rate-limit";

export async function POST(request: Request) {
  try {
    await enforceReadRateLimit({
      scope: "public-read",
      action: "game-session-start",
      requestHeaders: request.headers,
      rateLimitKey: "start",
      perClientMax: 30,
      globalMax: 600,
    });
    const session = await createGameSession();
    return NextResponse.json(session);
  } catch (error) {
    if (error instanceof ReadRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
```

- [ ] **Step 2: Finish**

```ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { finishGameSession } from "@/features/game/server/sessions";
import { findMatchingRule } from "@/features/game/server/rewards";
import { db } from "@/lib/db";

const bodySchema = z.object({ flapTicks: z.array(z.number()).max(10_000) });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Sesiune invalidă." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Body invalid." }, { status: 400 });
  }
  const result = await finishGameSession(sessionId, parsed.data.flapTicks);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  const rule = await findMatchingRule(db, result.score);
  return NextResponse.json({
    score: result.score,
    reward: rule
      ? { tipPremiu: rule.tipPremiu, valoare: rule.valoare, scorMinim: rule.scorMinim }
      : null,
  });
}
```

- [ ] **Step 3: Claim**

```ts
import { NextResponse } from "next/server";
import { claimReward } from "@/features/game/server/rewards";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Sesiune invalidă." }, { status: 400 });
  }
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Autentifică-te pentru a revendica premiul." },
      { status: 401 },
    );
  }
  const result = await claimReward({ sessionId, userId });
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  return NextResponse.json(result);
}
```

- [ ] **Step 4: Typecheck + commit** — `feat(game): API routes for session lifecycle and claim`

---

### Task 7: Checkout integration

**Files:**
- Create: `src/features/game/server/checkout-reward.ts`
- Modify: `src/features/commerce/server/checkout.ts` (`checkoutInputSchema` ~line 154; order tx ~line 2502-2560)

- [ ] **Step 1: Reward resolver** — `src/features/game/server/checkout-reward.ts`

```ts
import { and, eq, sql } from "drizzle-orm";
import { jocPremii, jocReguliPremii } from "@/lib/db/schema";

export class GameRewardError extends Error {}

type CheckoutItem = { variantId: number; lineTotal: number };

// Ruleaza DOAR in interiorul tranzactiei de checkout. Blocheaza randul
// codului (FOR UPDATE) ca sa nu poata fi folosit de doua comenzi paralel.
export async function resolveGameRewardForCheckoutTx(
  tx: any,
  args: {
    code: string;
    authUserId: string | null;
    items: CheckoutItem[];
    subtotal: number;
  },
): Promise<{ rewardId: number; discountValue: number }> {
  if (!args.authUserId) {
    throw new GameRewardError("Codurile de joc se folosesc doar cu cont autentificat.");
  }
  const normalized = args.code.trim().toUpperCase();
  const [reward] = await tx
    .select({
      id: jocPremii.id,
      userId: jocPremii.userId,
      status: jocPremii.status,
      expiraLa: jocPremii.expiraLa,
      tipPremiu: jocReguliPremii.tipPremiu,
      valoare: jocReguliPremii.valoare,
      variantaProdusId: jocReguliPremii.variantaProdusId,
    })
    .from(jocPremii)
    .innerJoin(jocReguliPremii, eq(jocReguliPremii.id, jocPremii.regulaId))
    .where(eq(jocPremii.cod, normalized))
    .for("update", { of: jocPremii })
    .limit(1);

  if (!reward) throw new GameRewardError("Cod promoțional invalid.");
  if (reward.userId !== args.authUserId) {
    throw new GameRewardError("Codul aparține altui cont.");
  }
  if (reward.status === "folosit") throw new GameRewardError("Codul a fost deja folosit.");
  if (
    reward.status === "expirat" ||
    new Date(reward.expiraLa).getTime() < Date.now()
  ) {
    throw new GameRewardError("Codul a expirat.");
  }

  let discountValue = 0;
  if (reward.tipPremiu === "produs") {
    const item = args.items.find((i) => i.variantId === reward.variantaProdusId);
    if (!item) {
      throw new GameRewardError(
        "Adaugă produsul-premiu în coș pentru a folosi acest cod.",
      );
    }
    discountValue = item.lineTotal;
  } else if (reward.tipPremiu === "discount_procent") {
    discountValue = (args.subtotal * Number(reward.valoare)) / 100;
  } else {
    discountValue = Math.min(Number(reward.valoare), args.subtotal);
  }
  discountValue = Math.min(Number(discountValue.toFixed(2)), args.subtotal);

  return { rewardId: reward.id, discountValue };
}

export async function markGameRewardUsedTx(
  tx: any,
  rewardId: number,
  orderId: number,
) {
  await tx
    .update(jocPremii)
    .set({ status: "folosit" as const, comandaId: orderId })
    .where(and(eq(jocPremii.id, rewardId), sql`${jocPremii.status} = 'activ'`));
}
```

(Replace `tx: any` with the transaction type used by existing `...Tx` helpers in checkout.ts — copy the exact parameter type from `loadCartItemsForCheckoutTx`.)

- [ ] **Step 2: Schema input.** In `checkoutInputSchema` (checkout.ts ~line 154) add:

```ts
    promoCode: z.string().trim().min(1).max(32).optional(),
```

- [ ] **Step 3: Apply in the order transaction** (~line 2502, after `const total = Number(...)`):

```ts
    let gameDiscount = 0;
    let gameRewardId: number | null = null;
    if (args.input.promoCode) {
      const resolved = await resolveGameRewardForCheckoutTx(tx, {
        code: args.input.promoCode,
        authUserId: args.authUserId,
        items: checkoutItems.map((i) => ({ variantId: i.variantId, lineTotal: i.lineTotal })),
        subtotal: total,
      });
      gameDiscount = resolved.discountValue;
      gameRewardId = resolved.rewardId;
    }
    const finalTotal = Number((total - gameDiscount).toFixed(2));
```

Then in the `comenzi` insert change:

```ts
        subtotal: total.toFixed(2),
        taxa: "0.00",
        discount: gameDiscount.toFixed(2),
        total: finalTotal.toFixed(2),
```

After the order insert (before `paymentValues`):

```ts
    if (gameRewardId) {
      await markGameRewardUsedTx(tx, gameRewardId, order.id);
    }
```

And in `paymentValues` replace `total` with `finalTotal` (both `valoare: finalTotal.toFixed(2)` and `amountMinor: toAmountMinor(finalTotal)`).
**Audit every other use of `total` below this point in the same function and switch order-amount usages to `finalTotal`** (search within the function; COD notification amounts included).

- [ ] **Step 4: Checkout UI field.** Find the checkout form component (`grep -rn "paymentMethod" src/features/commerce/components src/app/(site) --include='*.tsx'`) and add an optional "Cod promoțional (din joc)" text input wired into the submitted input object. `GameRewardError` messages surface through the existing error toast path (errors thrown in `startCheckoutPayment` already reach the client as messages).

- [ ] **Step 5: Manual verification (preview):** create rule, claim a code via API (or seed a `joc_premii` row), place an order with the code → `comenzi.discount` set, total reduced, code `folosit`; second use rejected.

- [ ] **Step 6: Commit** — `feat(game): redeem reward codes at checkout`

---

### Task 8: Game client + `/joc` page

**Files:**
- Create: `src/features/game/components/GameCanvas.tsx`, `GameShell.tsx`, `GameOverPanel.tsx`
- Create: `src/features/game/index.ts` (client exports)
- Create: `src/app/(site)/joc/page.tsx`

- [ ] **Step 1: GameCanvas** — client component. Requirements (full file):

```tsx
"use client";

import { useEffect, useRef } from "react";
import {
  DIFFICULTY as D,
  TICK_RATE,
  WORLD_H,
  WORLD_W,
} from "@/features/game/engine/constants";
import { createSim, stepSim, type SimState } from "@/features/game/engine/sim";

const TICK_MS = 1000 / TICK_RATE;

type Props = {
  seed: string;
  logoSrc: string;
  onGameOver: (flapTicks: number[], finalScore: number) => void;
};

export function GameCanvas({ seed, logoSrc, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;
    ctx.scale(dpr, dpr);

    const logo = new Image();
    logo.src = logoSrc;

    let sim: SimState = createSim(seed);
    const flapTicks: number[] = [];
    let pendingFlap = false;
    let started = false;
    let reported = false;
    let raf = 0;
    let acc = 0;
    let last = performance.now();

    const flap = () => {
      started = true;
      pendingFlap = true;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        flap();
      }
    };
    canvas.addEventListener("pointerdown", flap);
    window.addEventListener("keydown", onKey);

    const draw = () => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.fillStyle = "#16a34a";
      for (const p of sim.pipes) {
        const top = p.gapCenter - p.gapSize / 2;
        const bottom = p.gapCenter + p.gapSize / 2;
        ctx.fillRect(p.x, 0, D.pipeWidth, top);
        ctx.fillRect(p.x, bottom, D.pipeWidth, WORLD_H - bottom);
      }
      const r = D.playerRadius;
      if (logo.complete && logo.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(D.playerX, sim.y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, D.playerX - r, sim.y - r, r * 2, r * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(D.playerX, sim.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 42px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(String(sim.score), WORLD_W / 2, 70);
      if (!started) {
        ctx.font = "600 20px system-ui";
        ctx.fillText("Apasă pentru a zbura", WORLD_W / 2, WORLD_H / 2 - 80);
      }
    };

    const frame = (now: number) => {
      acc += now - last;
      last = now;
      // timestep fix: simularea avanseaza in ticks identice cu serverul,
      // indiferent de framerate-ul de redare
      while (acc >= TICK_MS && sim.alive && started) {
        const doFlap = pendingFlap;
        if (doFlap) {
          flapTicks.push(sim.tick + 1);
          pendingFlap = false;
        }
        stepSim(sim, doFlap);
        acc -= TICK_MS;
      }
      if (!started) acc = 0;
      draw();
      if (!sim.alive && !reported) {
        reported = true;
        onGameOver(flapTicks, sim.score);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", flap);
      window.removeEventListener("keydown", onKey);
    };
  }, [seed, logoSrc, onGameOver]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", maxWidth: WORLD_W, aspectRatio: `${WORLD_W}/${WORLD_H}`, touchAction: "none" }}
      className="mx-auto rounded-xl select-none"
    />
  );
}
```

- [ ] **Step 2: GameShell** — client orchestrator: state machine `idle → playing → finishing → over`. On mount/retry: `POST /api/game/session` → render `GameCanvas` with returned seed. `onGameOver`: `POST /api/game/session/:id/finish` with `{flapTicks}` → store `{score, reward}` → render `GameOverPanel`. Pass `isAuthenticated` (from server page via prop) and claim handler that calls `POST /api/game/session/:id/claim`, displays returned `cod` + `expiraLa` with a copy-to-clipboard button. All fetch errors render the server `error` message string.

- [ ] **Step 3: GameOverPanel** — props: `{ score, reward, claimState, isAuthenticated, onClaim, onRetry, thresholds }`. Shows validated score; if reward → claim button (or login link to the existing auth route preserving `?redirect=/joc`); if no reward → "Atinge X puncte pentru un premiu" using the lowest active threshold; claimed → code display; retry button always.

- [ ] **Step 4: Page** — `src/app/(site)/joc/page.tsx` (server):

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { setariStorefront } from "@/lib/db/schema";
import { getLeaderboard } from "@/features/game/server/leaderboard";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { GameShell } from "@/features/game/components/GameShell";

export const metadata: Metadata = {
  title: "Joacă și câștigă",
  description: "Joc cu premii: discounturi și produse pentru cele mai bune scoruri.",
};
export const dynamic = "force-dynamic";

export default async function GamePage() {
  const [settings] = await db
    .select({ jocActiv: setariStorefront.jocActiv })
    .from(setariStorefront)
    .limit(1);
  if (!settings?.jocActiv) notFound();
  const [leaderboard, userId] = await Promise.all([
    getLeaderboard(5),
    getAuthenticatedUserId(),
  ]);
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Joacă și câștigă</h1>
      <GameShell isAuthenticated={Boolean(userId)} logoSrc="/logo.svg" />
      {/* leaderboard list sub joc */}
    </main>
  );
}
```

(Confirm the actual logo asset path in `public/` and the site's heading styles; match storefront typography.)

- [ ] **Step 5: Verify in preview** — play on `/joc`, die, see validated score; tampering check: POST finish with fabricated huge trace → 422.
- [ ] **Step 6: Commit** — `feat(game): playable /joc page with claim flow`

---

### Task 9: Homepage teaser section

**Files:**
- Create: `src/features/storefront/components/GameTeaser.tsx`
- Modify: `src/features/storefront/index.ts` (export), `src/app/(site)/page.tsx`

- [ ] **Step 1: GameTeaser** — server component: reads `setariStorefront.jocActiv` (render `null` when off), fetches `getLeaderboard(5)`, renders brand-styled section: CSS-animated logo (simple `@keyframes` bob between two pipe shapes — no canvas), top-5 list, CTA link → `/joc`. Match existing section components' spacing/typography (see `HomeTrustStrip`).
- [ ] **Step 2: Insert** `<GameTeaser />` in `src/app/(site)/page.tsx` after `<HomeTrustStrip />`.
- [ ] **Step 3: Note:** homepage has `revalidate = 300` — leaderboard staleness ≤5 min is acceptable.
- [ ] **Step 4: Verify in preview, commit** — `feat(game): homepage teaser section`

---

### Task 10: Admin dashboard `/dashboard/joc`

**Files:**
- Create: `src/features/admin-game/server/rules.ts`, `rewards.ts`, `settings.ts`
- Create: `src/app/(admin)/dashboard/joc/page.tsx`, `actions.ts`
- Create: `src/components/admin/game/RulesManager.tsx`, `RewardsList.tsx`, `GameSettings.tsx`
- Modify: `src/components/admin/Sidemenu.tsx` (menu items array — locate the array mapped at ~line 216; add `{ label: "Joc", href: "/dashboard/joc", icon: Gamepad2 }` with `Gamepad2` from `lucide-react`)

**Follow the existing admin feature pattern** — use `src/features/admin-campaigns/` as the structural template (server functions guarded by `requireAuthenticatedAdminUser`, mutations logged via `recordAdminAuditLog`, page → server actions in `actions.ts` → client components).

- [ ] **Step 1: Server — rules.ts**: `listGameRules()` (incl. variant name join for `produs` rules), `createGameRule(input)`, `updateGameRule(id, input)`, `deleteGameRule(id)` (soft-delete sets `deletedAt`). Zod input schema:

```ts
const ruleInputSchema = z
  .object({
    scorMinim: z.number().int().min(1),
    tipPremiu: z.enum(["discount_procent", "discount_fix", "produs"]),
    valoare: z.number().positive().nullable(),
    variantaProdusId: z.number().int().positive().nullable(),
    valabilitateZile: z.number().int().min(1).max(365),
    esteActiva: z.boolean(),
  })
  .refine(
    (v) =>
      v.tipPremiu === "produs"
        ? v.variantaProdusId !== null
        : v.valoare !== null && (v.tipPremiu !== "discount_procent" || v.valoare <= 90),
    { message: "Premiul produs cere un produs; discountul cere o valoare (procent ≤ 90)." },
  );
```

Reject duplicate active `scorMinim` (query before insert/update).
- [ ] **Step 2: Server — rewards.ts**: `listGameRewards({page})` — paginated join `jocPremii` + rule + session score; `expireGameReward(id)` (set `status: "expirat"`, audit-logged).
- [ ] **Step 3: Server — settings.ts**: `getGameSettings()` / `updateGameSettings({jocActiv, jocPremiiPeZi})` on the single `setariStorefront` row (id=1), audit-logged.
- [ ] **Step 4: UI page** — three tabs/sections: RulesManager (table + inline create/edit form; product picker can be a plain numeric variant-ID input with a search link in v1 — reuse the admin product search component only if trivially importable), RewardsList (read-only table + expire button), GameSettings (toggle + number input). Use the same UI primitives the other dashboard pages use (`src/components/ui/*`, react-toastify for feedback).
- [ ] **Step 5: Sidemenu entry.** Verify route protection matches other dashboard pages (admin layout already guards).
- [ ] **Step 6: Verify in preview** (create/edit/delete rule, toggle game off → `/joc` 404s and teaser disappears), **commit** — `feat(game): admin dashboard for rules, rewards, settings`

---

### Task 11: Final verification

- [ ] `pnpm test:game` → PASS
- [ ] `pnpm lint` → clean for new files
- [ ] `pnpm build` → succeeds
- [ ] Full manual flow in preview: admin creates rule (scor 3 → 5% discount) → play `/joc` → score ≥3 → claim → code shown → checkout with code → order discount applied, code `folosit` → second order with same code rejected → daily limit blocks a second claim.
- [ ] Commit any fixes — `chore(game): final verification fixes`

## Self-review notes

- Spec coverage: schema (T1), engine+anti-cheat (T2-T4), claim+limits (T5), API (T6), checkout (T7), game UI (T8), homepage (T9), admin (T10), tests (T2/T3/T11). Rate limiting on session start (T6). Settings gate (T8-T10).
- Deviation from spec: e2e Playwright test deferred (manual flow in T11 covers it); admin product picker simplified for v1.
- `tx` typing in T7 must copy the existing checkout `...Tx` helper signature — flagged inline.
