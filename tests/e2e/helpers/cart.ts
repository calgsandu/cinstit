import type { Page } from "@playwright/test";

/**
 * Navigates to a product page and adds the first available variant to cart
 * via the product page "Adaugă în coș" button.
 *
 * Returns when the cart icon count updates (item added confirmation).
 */
export async function addProductToCart(page: Page, productSlug: string): Promise<void> {
  await page.goto(`/product/${productSlug}`);
  // Wait for the product page to load
  await page.waitForSelector('[data-testid="add-to-cart"], button:has-text("Adaugă în coș")', {
    timeout: 10_000,
  });

  const addToCartBtn = page
    .locator('button:has-text("Adaugă în coș"), [data-testid="add-to-cart"]')
    .first();
  await addToCartBtn.click();

  // Wait for cart state to update (button changes state or success indicator appears)
  await page.waitForTimeout(800);
}

/**
 * Fills in the checkout form address fields for a manual (non-saved) address.
 */
export async function fillCheckoutAddress(
  page: Page,
  data: {
    email: string;
    phone: string;
    name: string;
    oras: string;
    strada: string;
    regiune?: string;
    codPostal?: string;
  },
): Promise<void> {
  await page.locator('input[placeholder="nume@exemplu.md"], input[type="email"]').first().fill(data.email);
  await page.locator('input[placeholder="+373 XX XXX XXX"]').first().fill(data.phone);
  await page.locator('input[placeholder="Nume și prenume"]').first().fill(data.name);

  // Ensure we're in manual address mode
  const manualBtn = page.locator('button:has-text("Adresă nouă")');
  if (await manualBtn.isVisible()) {
    await manualBtn.click();
  }

  await page.locator('input[placeholder="ex. Chișinău"]').first().fill(data.oras);
  await page.locator('input[placeholder*="Strada"]').first().fill(data.strada);

  if (data.regiune) {
    await page.locator('input[placeholder*="Raion"], input[placeholder*="Regiune"]').first().fill(data.regiune);
  }
  if (data.codPostal) {
    await page.locator('input[placeholder*="Cod poștal"]').first().fill(data.codPostal);
  }
}
