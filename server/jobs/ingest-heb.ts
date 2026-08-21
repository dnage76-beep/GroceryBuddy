// Entry point: ingest H-E-B store prices for a ZIP code.
//
// Run with: npx tsx server/jobs/ingest-heb.ts --zip 77024
//
// H-E-B is Texas-only. This scrapes heb.com search results using Playwright.

import { ingestHebStore } from '../adapters/heb/ingest.js';
import { supabase } from '../db/client.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-heb');

async function main() {
  const zipArg = process.argv.find((a) => a.startsWith('--zip'));
  const zip = zipArg ? process.argv[process.argv.indexOf(zipArg) + 1] : process.argv[2];

  if (!zip || !/^\d{5}$/.test(zip)) {
    console.error('Usage: npx tsx server/jobs/ingest-heb.ts --zip 77024');
    process.exit(1);
  }

  log.info(`Starting H-E-B ingest for ZIP ${zip}`);

  // Ensure a virtual H-E-B store exists for this ZIP
  const storeId = `heb-${zip}`;
  await supabase.from('stores').upsert({
    id: storeId,
    name: `H-E-B (${zip})`,
    chain: 'heb',
    address: '',
    city: '',
    state: 'TX',
    zip,
    lat: 0,
    lng: 0,
    type: 'standard',
    price_level: 2,
    active: true,
  }, { onConflict: 'id' });

  const result = await ingestHebStore({
    storeId,
    zip,
    chain: 'heb',
  });

  log.info(`Done: ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors`);

  if (result.errors.length > 0) {
    log.warn('Errors:', result.errors.slice(0, 5));
  }
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
