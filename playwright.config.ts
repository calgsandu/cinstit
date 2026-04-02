import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests require a running Next.js dev/preview server and a seeded DB.
 *
 * Required env vars (copy from .env.example and fill in):
 *   DATABASE_URL, NEON_AUTH_COOKIE_SECRET, APP_URL, PAYMENT_RESULT_TOKEN_SECRET,
 *   GUEST_CART_TOKEN_SECRET, MAIB_* (sandbox credentials for card-payment tests),
 *   RESEND_API_KEY, CLOUDINARY_*, TEST_PRODUCT_SLUG
 *
 * Setup before running:
 *   1. pnpm add -D @playwright/test
 *   2. pnpm exec playwright install chromium
 *   3. Set TEST_PRODUCT_SLUG to a valid, in-stock product slug in the test DB
 *   4. pnpm test:e2e
 */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: ".tmp-e2e/results",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // Disable CSP enforcement in tests so network mocking works
    bypassCSP: true,
    // Pretend we already accepted cookies so banners don't block interactions
    storageState: {
      cookies: [],
      origins: [
        {
          origin: BASE_URL,
          localStorage: [{ name: "cookie_consent_v1", value: "accepted" }],
        },
      ],
    },
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  // Automatically start the dev server when running locally
  webServer: process.env.CI
    ? undefined
    : {
        command: "pnpm dev",
        url: BASE_URL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
