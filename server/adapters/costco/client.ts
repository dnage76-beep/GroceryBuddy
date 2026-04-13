// Costco scraper via Playwright.
//
// Costco's main site (costco.com) hides most grocery prices behind
// membership login. However, sameday.costco.com (Instacart-powered)
// shows delivery/pickup prices by warehouse without requiring login.
// We scrape that instead -- prices are slightly higher than in-warehouse
// but still representative for comparison purposes.

import { chromium, type Browser, type BrowserContext } from 'playwright';

export interface CostcoProduct {
  slug: string;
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

/**
 * Prime the Costco sameday session to a ZIP so results reflect the
 * nearest warehouse's inventory and pricing.
 */
export async function primeStore(context: BrowserContext, zip: string): Promise<void> {
  const page = await context.newPage();
  try {
    await page.goto(`https://sameday.costco.com/store/costco/storefront?zipcode=${zip}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForTimeout(3000);
  } catch {
    // Non-fatal
  } finally {
    await page.close();
  }
}

export async function searchProducts(context: BrowserContext, term: string, limit = 6): Promise<CostcoProduct[]> {
  const page = await context.newPage();
  try {
    await page.goto(`https://sameday.costco.com/store/costco/search/${encodeURIComponent(term)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // Instacart-powered pages render product cards with item links
    try {
      await page.waitForSelector('a[href*="/product/"], [class*="ItemCard"], [data-testid="item-card"]', { timeout: 15000 });
    } catch {
      return [];
    }
    await page.waitForTimeout(2000);

    const items = await page.evaluate((lim) => {
      const out: any[] = [];
      // Instacart renders product cards as links or within containers
      const cards = document.querySelectorAll('a[href*="/product/"], li[class*="item"], [data-testid="item-card"]');
      const seen = new Set<string>();

      for (const card of Array.from(cards)) {
        // Find the product link
        const link = card.tagName === 'A' ? card : card.querySelector('a[href*="/product/"]');
        if (!link) continue;
        const href = link.getAttribute('href') ?? '';
        const slugMatch = href.match(/\/product\/([^?#]+)/);
        const slug = slugMatch ? slugMatch[1] : href.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 64);
        if (!slug || seen.has(slug)) continue;
        seen.add(slug);

        const rawText = (card.textContent ?? '').trim();

        // Costco/Instacart prices show as "$X.YY"
        const priceMatch = rawText.match(/\$(\d+(?:\.\d{1,2})?)/);
        if (!priceMatch) continue;
        const price = parseFloat(priceMatch[1]);

        // Title from heading or aria-label
        const titleEl = card.querySelector('h2, h3, [class*="ItemName"], [class*="item-title"], [data-testid*="name"]');
        let title = titleEl?.textContent?.trim() ?? '';
        if (!title) {
          title = (link as HTMLElement).getAttribute('aria-label') ?? rawText.slice(0, rawText.indexOf('$')).trim();
        }

        // Brand is often the first line or in a dedicated span
        const brandEl = card.querySelector('[class*="brand"], [data-testid*="brand"]');
        const brand = brandEl?.textContent?.trim() ?? null;

        // Size extraction
        const sizeEl = card.querySelector('[class*="size"], [class*="weight"], [data-testid*="size"]');
        let size = sizeEl?.textContent?.trim() ?? null;
        if (!size) {
          const sizeMatch = title.match(/(\d+(?:\.\d+)?\s*(?:fl\s*oz|oz|lb|lbs|gal|ct|count|pk|pack|g|kg|ml|l))/i);
          size = sizeMatch ? sizeMatch[1] : null;
        }

        const img = card.querySelector('img');
        const imageUrl = img?.getAttribute('src') ?? null;

        const base = 'https://sameday.costco.com';
        out.push({
          slug,
          title: title || slug.replace(/-/g, ' '),
          brand,
          size,
          price,
          imageUrl,
          url: href.startsWith('http') ? href : base + href,
        });
        if (out.length >= lim) break;
      }
      return out;
    }, limit);

    return items;
  } finally {
    await page.close();
  }
}
