// Whole Foods scraper via Playwright.
//
// WFM's search page (wholefoodsmarket.com/search) is powered by Amazon's
// catalog, renders product tiles in the DOM with brand + title + price,
// and has no bot wall worth worrying about. We launch a headless browser,
// navigate once to set a store, then search each term and parse results.

import { chromium, type Browser, type BrowserContext } from 'playwright';

export interface WfmProduct {
  slug: string;       // unique path slug, used as our product id
  title: string;
  brand: string | null;
  size: string | null;
  price: number | null;
  imageUrl: string | null;
  url: string;
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';

export async function createBrowser(): Promise<{ browser: Browser; context: BrowserContext }> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: UA,
    viewport: { width: 1280, height: 800 },
    locale: 'en-US',
    timezoneId: 'America/Chicago',
  });
  return { browser, context };
}

/** Prime the session to a specific Whole Foods location. Safe to call once per run. */
export async function primeStore(context: BrowserContext, storeSlug: string): Promise<void> {
  const page = await context.newPage();
  try {
    await page.goto(`https://www.wholefoodsmarket.com/stores/${storeSlug}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForTimeout(2000);
  } catch {
    // Non-fatal; search still works without a set store
  } finally {
    await page.close();
  }
}

export async function searchProducts(context: BrowserContext, term: string, limit = 6): Promise<WfmProduct[]> {
  const page = await context.newPage();
  try {
    await page.goto(`https://www.wholefoodsmarket.com/search?text=${encodeURIComponent(term)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    // Wait for product tiles; tolerate some pages loading slower
    try {
      await page.waitForSelector('a[href*="/grocery/product/"]', { timeout: 12000 });
    } catch {
      return [];
    }
    await page.waitForTimeout(1500);

    const items = await page.evaluate((lim) => {
      const out: any[] = [];
      const links = document.querySelectorAll('a[href*="/grocery/product/"]');
      const seen = new Set<string>();
      for (const a of Array.from(links)) {
        const href = a.getAttribute('href') ?? '';
        const slugMatch = href.match(/\/grocery\/product\/([^?]+)/);
        if (!slugMatch) continue;
        const slug = slugMatch[1];
        if (seen.has(slug)) continue;
        seen.add(slug);

        const rawText = (a.textContent ?? '').trim();
        // Pattern: "BrandBrand Name Product - size$X.YY"
        const priceMatch = rawText.match(/\$(\d+(?:\.\d{1,2})?)/);
        if (!priceMatch) continue;
        const price = parseFloat(priceMatch[1]);

        // Strip the price from the display, then try to split brand/title
        const withoutPrice = rawText.slice(0, rawText.indexOf('$')).trim();
        // The brand often repeats at the start ("Organic ValleyOrganic Valley Organic Whole Milk")
        let brand: string | null = null;
        let title = withoutPrice;
        // Look for a repeated prefix word
        const repeatMatch = withoutPrice.match(/^(.{3,30}?)\1/);
        if (repeatMatch) {
          brand = repeatMatch[1].trim();
          title = withoutPrice.slice(brand.length * 2).trim() || withoutPrice;
        }

        // Extract a size hint from the title
        const sizeMatch = title.match(/(\d+(?:\.\d+)?\s*(?:fl\s*oz|oz|lb|lbs|gal|gl|ct|count|pk|pack|g|kg|ml|l))/i);
        const size = sizeMatch ? sizeMatch[1] : null;

        const img = a.querySelector('img');
        const imageUrl = img?.getAttribute('src') ?? null;

        out.push({ slug, title, brand, size, price, imageUrl, url: 'https://www.wholefoodsmarket.com' + href });
        if (out.length >= lim) break;
      }
      return out;
    }, limit);

    return items;
  } finally {
    await page.close();
  }
}
