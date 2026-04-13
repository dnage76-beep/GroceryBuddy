// ALDI scraper via Playwright.
//
// ALDI's website (aldi.us) has a product search page that renders tiles
// with product name, size, and price. No API available. We set the store
// location to Palatine-area by ZIP, then search each canonical term.

import { chromium, type Browser, type BrowserContext } from 'playwright';

export interface AldiProduct {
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
 * Prime the ALDI session to a specific ZIP code so search results
 * reflect local store inventory and pricing.
 */
export async function primeStore(context: BrowserContext, zip: string): Promise<void> {
  const page = await context.newPage();
  try {
    // Navigate to the store locator which sets the geo cookie
    await page.goto(`https://new.aldi.us/results?q=${zip}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForTimeout(2000);
  } catch {
    // Non-fatal; search still returns national results
  } finally {
    await page.close();
  }
}

export async function searchProducts(context: BrowserContext, term: string, limit = 6): Promise<AldiProduct[]> {
  const page = await context.newPage();
  try {
    await page.goto(`https://new.aldi.us/results?q=${encodeURIComponent(term)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // Wait for product tiles to appear
    try {
      await page.waitForSelector('[data-testid="product-tile"], .product-tile, a[href*="/product/"]', { timeout: 12000 });
    } catch {
      return [];
    }
    await page.waitForTimeout(1500);

    const items = await page.evaluate((lim) => {
      const out: any[] = [];
      // ALDI renders product cards as links to /product/<slug>
      const cards = document.querySelectorAll('a[href*="/product/"]');
      const seen = new Set<string>();

      for (const card of Array.from(cards)) {
        const href = card.getAttribute('href') ?? '';
        const slugMatch = href.match(/\/product\/([^?#]+)/);
        if (!slugMatch) continue;
        const slug = slugMatch[1];
        if (seen.has(slug)) continue;
        seen.add(slug);

        const rawText = (card.textContent ?? '').trim();

        // Extract price - ALDI uses "$X.YY" format
        const priceMatch = rawText.match(/\$(\d+(?:\.\d{1,2})?)/);
        if (!priceMatch) continue;
        const price = parseFloat(priceMatch[1]);

        // Get the displayable title from the card
        const titleEl = card.querySelector('h2, h3, [class*="title"], [class*="name"], [data-testid*="name"]');
        let title = titleEl?.textContent?.trim() ?? '';
        if (!title) {
          // Fallback: strip price from raw text
          title = rawText.slice(0, rawText.indexOf('$')).trim();
        }

        // Try to find brand
        const brandEl = card.querySelector('[class*="brand"], [data-testid*="brand"]');
        const brand = brandEl?.textContent?.trim() ?? null;

        // Extract size from title or a dedicated element
        const sizeEl = card.querySelector('[class*="size"], [class*="weight"], [data-testid*="size"]');
        let size = sizeEl?.textContent?.trim() ?? null;
        if (!size) {
          const sizeMatch = title.match(/(\d+(?:\.\d+)?\s*(?:fl\s*oz|oz|lb|lbs|gal|ct|count|pk|pack|g|kg|ml|l))/i);
          size = sizeMatch ? sizeMatch[1] : null;
        }

        const img = card.querySelector('img');
        const imageUrl = img?.getAttribute('src') ?? null;

        const base = 'https://new.aldi.us';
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
