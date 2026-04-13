// Live integration test against the real Kroger API.
// Run with: npx tsx server/adapters/kroger/test-live.ts
//
// This script verifies the full flow:
// 1. OAuth token exchange with real credentials
// 2. Find Mariano's locations near Palatine (ZIP 60067)
// 3. Search for "milk" at the Palatine Mariano's and print first 3 results with prices
// 4. Search for "eggs", "bananas", "chicken breast" to sanity check

import { getToken, findLocations, searchProducts, extractPrice } from './client.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('kroger-live-test');

async function main() {
  log.info('=== KROGER LIVE API TEST ===');

  // Step 1: OAuth
  log.info('Step 1: Requesting access token...');
  const token = await getToken();
  log.info(`Got token (${token.length} chars)`);

  // Step 2: Find Mariano's in Palatine
  log.info('Step 2: Finding Mariano\'s locations near 60067...');
  const marianos = await findLocations({
    zipCode: '60067',
    chain: 'MARIANOS',
    radiusInMiles: 15,
    limit: 10,
  });
  log.info(`Found ${marianos.length} Mariano's locations:`);
  marianos.forEach((m) => {
    log.info(`  - ${m.locationId}: ${m.name} at ${m.address.addressLine1}, ${m.address.city}, ${m.address.state} ${m.address.zipCode}`);
  });

  if (marianos.length === 0) {
    log.error('No Mariano\'s found. Check API access / ZIP.');
    process.exit(1);
  }

  // Pick the first one (should be Palatine)
  const palatine = marianos.find((m) => m.address.city.toLowerCase() === 'palatine') ?? marianos[0];
  log.info(`Using location: ${palatine.name} (${palatine.locationId})`);

  // Step 3: Search common items
  const searchTerms = ['whole milk', 'eggs', 'bananas', 'chicken breast'];
  for (const term of searchTerms) {
    log.info(`Step 3: Searching "${term}" at ${palatine.locationId}`);
    const products = await searchProducts({
      term,
      locationId: palatine.locationId,
      limit: 3,
    });
    log.info(`  Found ${products.length} products`);
    products.forEach((p) => {
      const price = extractPrice(p);
      const priceStr = price
        ? (price.onSale
            ? `$${price.promo?.toFixed(2)} (sale, reg $${price.regular.toFixed(2)})`
            : `$${price.regular.toFixed(2)}`)
        : 'NO PRICE';
      log.info(`    [${p.productId}] ${p.brand ?? ''} ${p.description} ${price?.size ?? ''} — ${priceStr}`);
    });
  }

  log.info('=== KROGER LIVE API TEST PASSED ===');
}

main().catch((e) => {
  log.error('Test failed', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
