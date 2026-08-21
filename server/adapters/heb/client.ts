// H-E-B Playwright scraper.
//
// H-E-B uses Apollo GraphQL with data embedded in window.__APOLLO_STATE__.
// We scrape heb.com search results and parse the Apollo cache from the HTML.
//
// URL pattern: https://www.heb.com/search/?q={term}
//
// The __APOLLO_STATE__ object contains product data keyed by Apollo cache IDs
// like 'Product:12345'. Each product has title, brand, price, size, image, etc.

import { chromium, type BrowserContext, type Browser } from 'playwright';
import { createLogger } from '../../lib/log.js';

const log = createLogger('heb-client');
const BASE = 'https://www.heb.com';

export interface HebProduct {
  id: string;
  title: string;
  brand: string | null;
  price: number | null;
  size: string | null;
  imageUrl: string | null;
  url: string;
  slug: string;
}

export async function createBrowser(): Promise<{ browser: Browser; context: BrowserContext }> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 },
  });
  return { browser, context };
}

/**
 * Set the store/ZIP context for H-E-B. Their site uses cookies to determine
 * which store's prices to show.
 */
export async function primeStore(context: BrowserContext, zip: string): Promise<void> {
  const page = await context.newPage();
  try {
    await page.goto(`${BASE}/search/?q=milk`, { waitUntil: 'domcontentloaded', timeout: 15000 });

    // Try to set ZIP in the store selector if it appears
    const zipInput = page.locator('input[data-testid="zipcode-input"], input[placeholder*="ZIP"]').first();
    if (await zipInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await zipInput.fill(zip);
      const submitBtn = page.locator('button[data-testid="zipcode-submit"], button:has-text("Update")').first();
      if (await submitBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await submitBtn.click();
        await page.waitForTimeout(2000);
      }
    }
  } catch (e) {
    log.warn('primeStore partial failure (non-fatal)', e instanceof Error ? e.message : String(e));
  } finally {
    await page.close();
  }
}

/**
 * Search H-E-B for a term and extract products from the Apollo state.
 */
export async function searchProducts(
  context: BrowserContext,
  term: string,
  maxResults: number = 4,
): Promise<HebProduct[]> {
  const page = await context.newPage();
  const products: HebProduct[] = [];

  try {
    const url = `${BASE}/search/?q=${encodeURIComponent(term)}`;
    log.debug(`GET ${url}`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });

    // Wait for content to render
    await page.waitForTimeout(3000);

    // Try to extract from window.__APOLLO_STATE__
    const apolloData = await page.evaluate(() => {
      try {
        return (window as any).__APOLLO_STATE__ ?? null;
      } catch {
        return null;
      }
    });

    if (apolloData && typeof apolloData === 'object') {
      const entries = Object.entries(apolloData);
      for (const [key, val] of entries) {
        if (!key.startsWith('Product:') || typeof val !== 'object' || !val) continue;
        const v = val as Record<string, any>;

        const price = v.price?.amount ?? v.regularPrice ?? v.listPrice ?? null;
        if (price === null || price <= 0) continue;

        const title = v.name ?? v.description ?? '';
        const slug = (v.slug ?? v.id ?? key.replace('Product:', '')).slice(0, 64);

        products.push({
          id: String(v.id ?? key.replace('Product:', '')),
          title,
          brand: v.brand?.name ?? v.brand ?? null,
          price: typeof price === 'number' ? price : parseFloat(price),
          size: v.unitSize ?? v.size ?? null,
          imageUrl: v.image?.url ?? v.primaryImageUrl ?? null,
          url: v.slug ? `${BASE}/product-detail/${v.slug}` : url,
          slug,
        });

        if (products.length >= maxResults) break;
      }
    }

    // Fallback: scrape from DOM if Apollo state wasn't available
    if (products.length === 0) {
      const cards = page.locator('[data-testid="product-card"], .product-card, article[class*="product"]');
      const count = Math.min(await cards.count(), maxResults);

      for (let i = 0; i < count; i++) {
        try {
          const card = cards.nth(i);
          const title = await card.locator('h2, h3, [data-testid="product-title"], .product-title').first().textContent().catch(() => null);
          const priceText = await card.locator('[data-testid="product-price"], .product-price, span[class*="price"]').first().textContent().catch(() => null);
          const link = await card.locator('a[href*="/product"]').first().getAttribute('href').catch(() => null);
          const img = await card.locator('img').first().getAttribute('src').catch(() => null);

          if (!title || !priceText) continue;

          const priceMatch = priceText.match(/\$(\d+(?:\.\d{1,2})?)/);
          if (!priceMatch) continue;

          const slug = (link ?? title).replace(/[^a-z0-9-]/gi, '-').slice(0, 64);
          products.push({
            id: slug,
            title: title.trim(),
            brand: null,
            price: parseFloat(priceMatch[1]),
            size: null,
            imageUrl: img,
            url: link ? `${BASE}${link}` : url,
            slug,
          });
        } catch {
          continue;
        }
      }
    }
  } catch (e) {
    log.error(`searchProducts failed for "${term}"`, e instanceof Error ? e.message : String(e));
  } finally {
    await page.close();
  }

  return products;
}
