# Checkout Reward Summary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make checkout reward selection update the order summary and carry account gift rewards through cart to checkout.

**Architecture:** Keep server checkout validation authoritative. Persist one selected reward code on the cart, validate it while building cart snapshots, and use the validated snapshot in both cart and checkout. URL parameters select or replace the persistent code but are not the source of truth.

**Tech Stack:** Next.js 16, React 19, TypeScript, Node test runner.

---

### Task 1: Reward Summary Helpers

**Files:**
- Modify: `src/lib/payments/checkout-payment-method.ts`
- Modify: `tests/payments/checkout-payment-method.test.ts`

- [x] Add failing tests for final total calculation and encoded checkout reward URL.
- [x] Run the targeted test and confirm it fails.
- [x] Implement `buildCheckoutRewardSummary` and `buildRewardCheckoutUrl`.
- [x] Run the targeted test and confirm it passes.

### Task 2: Shared Checkout Reward State

**Files:**
- Modify: `src/app/(site)/checkout/page.tsx`
- Modify: `src/features/commerce/components/CheckoutPageContent.tsx`
- Modify: `src/features/commerce/components/CheckoutFormClient.tsx`
- Modify: `src/features/commerce/server/checkout.ts`

- [x] Pass the reward query parameter into checkout content.
- [x] Lift selected reward state into checkout content and validate it against active rewards.
- [x] Pass selection state into the form.
- [x] Render subtotal, reward discount, final total, and free product line state.

### Task 3: Account Gift Redirect Through Cart

**Files:**
- Modify: `src/features/account/components/RewardsPanel.tsx`
- Modify: `src/app/(site)/cart/page.tsx`
- Modify: `src/features/commerce/components/CartPageContent.tsx`

- [x] After adding the product, navigate to the encoded cart reward URL.
- [x] Preserve the reward code when continuing from cart to checkout.
- [x] Keep the existing error behavior when cart mutation fails.

### Task 4: Verification

**Files:**
- Verify all modified files.

- [x] Run targeted payment tests.
- [x] Run targeted ESLint.
- [x] Run `pnpm exec tsc --noEmit`.
- [x] Run `pnpm build`.

### Task 5: Persistent Cart Reward

**Files:**
- Modify: `src/lib/db/schema.ts`
- Create: `src/lib/db/migrations/0026_cart_selected_reward.sql`
- Modify: `src/features/commerce/server/cart.ts`
- Modify: `src/features/commerce/actions/cart.ts`
- Modify: `src/app/(site)/cart/page.tsx`
- Modify: `src/features/commerce/components/CartPageContent.tsx`

- [x] Add a nullable selected reward code to each cart.
- [x] Validate the selected reward when building the cart snapshot and clear invalid selections.
- [x] Persist reward selection from account/cart URL and checkout selection.
- [x] Render reward code, free product state, discount, and final total in cart.
